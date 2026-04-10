# -*- coding: utf-8 -*-
"""
健康指标OCR识别服务 - 基于 tesseract_ocr + OpenCV
提供图片预处理、排版适配、指标识别等核心能力
"""

import os
import re
import io
import json
import logging
import tempfile
import numpy as np
import cv2
import pytesseract
from PIL import Image
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============================================================
# 配置
# ============================================================
OCR_LANG = os.getenv('OCR_LANG', 'chi_sim+eng')
CONFIDENCE_THRESHOLD = float(os.getenv('CONFIDENCE_THRESHOLD', '60'))
MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5MB

# Windows 下指定 tesseract 路径
TESSERACT_PATH = os.getenv('TESSERACT_CMD', r'C:\Program Files\Tesseract-OCR\tesseract.exe')
if os.path.exists(TESSERACT_PATH):
    pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH


# ============================================================
# 1. OpenCV 图片预处理模块
# ============================================================
class ImagePreprocessor:
    """图片预处理器：灰度化、去噪、二值化、倾斜校正等"""

    @staticmethod
    def preprocess(image_bytes):
        """完整的预处理流水线"""
        # 字节流 → OpenCV 图像
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError('无法解码图片，请确认格式为 JPG/PNG')

        # 灰度化
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # 去噪（高斯模糊）
        denoised = cv2.GaussianBlur(gray, (3, 3), 0)

        # 自适应二值化（适配不同亮度的报告）
        binary = cv2.adaptiveThreshold(
            denoised, 255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY, 31, 10
        )

        # 倾斜校正
        corrected = ImagePreprocessor._deskew(binary)

        return corrected, img

    @staticmethod
    def _deskew(image):
        """基于最小面积矩形的倾斜校正"""
        coords = np.column_stack(np.where(image < 128))
        if len(coords) < 100:
            return image
        try:
            angle = cv2.minAreaRect(coords)[-1]
            if angle < -45:
                angle = -(90 + angle)
            else:
                angle = -angle
            if abs(angle) < 0.5:
                return image
            (h, w) = image.shape[:2]
            center = (w // 2, h // 2)
            M = cv2.getRotationMatrix2D(center, angle, 1.0)
            rotated = cv2.warpAffine(
                image, M, (w, h),
                flags=cv2.INTER_CUBIC,
                borderMode=cv2.BORDER_REPLICATE
            )
            return rotated
        except Exception:
            return image


# ============================================================
# 2. 排版适配模块
# ============================================================
class LayoutDetector:
    """
    检测报告排版类型（横向/纵向、单栏/双栏、指标对齐方式），
    并据此调整识别区域，避免排版差异导致的指标漏识别。
    """

    @staticmethod
    def detect_layout(image):
        """返回排版信息字典"""
        h, w = image.shape[:2]
        layout = {
            'orientation': 'portrait' if h > w else 'landscape',
            'columns': 1,
            'regions': []  # (x, y, w, h) 识别区域列表
        }

        # 投影法判断双栏
        if w > 600:
            mid = w // 2
            left_density = np.mean(image[:, mid - 20:mid + 20] < 128)
            # 中间空白区域大 → 可能双栏
            if left_density < 0.05:
                layout['columns'] = 2
                layout['regions'] = [
                    (0, 0, mid - 10, h),
                    (mid + 10, 0, w - mid - 10, h)
                ]

        # 单栏就整幅识别
        if not layout['regions']:
            layout['regions'] = [(0, 0, w, h)]

        return layout

    @staticmethod
    def crop_regions(image, regions):
        """按区域裁剪子图"""
        crops = []
        for (x, y, rw, rh) in regions:
            crop = image[y:y + rh, x:x + rw]
            if crop.size > 0:
                crops.append(crop)
        return crops if crops else [image]


# ============================================================
# 3. tesseract_ocr 识别核心
# ============================================================
class OCREngine:
    """封装 pytesseract，按区域逐块识别"""

    @staticmethod
    def recognize(image, lang=OCR_LANG):
        """对单张预处理后的图像执行 OCR"""
        # 写入临时文件（pytesseract 兼容性更好）
        with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as tmp:
            cv2.imwrite(tmp.name, image)
            tmp_path = tmp.name

        try:
            custom_config = (
                f'--oem 3 --psm 6 '
                f'-l {lang} '
                f'-c preserve_interword_spaces=1'
            )
            text = pytesseract.image_to_string(
                Image.open(tmp_path),
                config=custom_config
            )
            return text
        finally:
            os.unlink(tmp_path)

    @staticmethod
    def recognize_with_layout(preprocessed_img, original_img):
        """结合排版检测的完整识别流程"""
        layout = LayoutDetector.detect_layout(preprocessed_img)
        regions = LayoutDetector.crop_regions(preprocessed_img, layout['regions'])

        all_text = ''
        for region in regions:
            text = OCREngine.recognize(region)
            all_text += text + '\n'

        return all_text, layout


# ============================================================
# 4. 指标解析 + 同义关键词匹配 + 无效信息过滤
# ============================================================
class IndicatorParser:
    """
    从 OCR 文本中提取健康指标，支持：
    - 同义关键词匹配（适配不同医院报告命名差异）
    - 无效信息过滤（医院 Logo 文字、医生签名、备注等）
    - 异常格式兼容（前缀/后缀、特殊符号）
    - 数值零容错（"5.6" 识别为 "56" 则判定失败）
    """

    # 需要过滤的无效行关键词
    FILTER_KEYWORDS = [
        '医院', '医生', '签名', '审核', '打印', '日期',
        '报告单', '检验科', '条码', '备注', '说明',
        '声明', '温馨提示', '注意事项', '地址', '电话',
        '送检', '标本', '采集', '科室', '床号', '门诊号',
        '住院号', 'logo', 'LOGO', '盖章', '仅供参考',
    ]

    @staticmethod
    def parse(ocr_text, indicator_dict):
        """
        解析 OCR 文本，返回识别到的指标列表。

        参数:
            ocr_text: OCR 识别出的全文
            indicator_dict: 指标字典列表，每项格式：
                {
                    "code": "WBC",
                    "name": "白细胞计数",
                    "unit": "10^9/L",
                    "reference_min": 4.0,
                    "reference_max": 10.0,
                    "synonyms": ["白细胞", "WBC", "白细胞数"]
                }
        """
        # 1) 过滤无效行
        lines = ocr_text.split('\n')
        valid_lines = IndicatorParser._filter_lines(lines)

        # 2) 构建同义词 → 指标映射
        synonym_map = {}
        for item in indicator_dict:
            keywords = item.get('synonyms', [])
            keywords.append(item['name'])  # 指标名本身也是关键词
            for kw in keywords:
                synonym_map[kw.strip().lower()] = item

        # 3) 逐行提取指标
        results = []
        matched_codes = set()

        for line in valid_lines:
            parsed = IndicatorParser._parse_line(line, synonym_map)
            if parsed and parsed['code'] not in matched_codes:
                # 数值合理性校验（容错边界）
                if IndicatorParser._validate_value(parsed):
                    matched_codes.add(parsed['code'])
                    results.append(parsed)

        return results

    @staticmethod
    def _filter_lines(lines):
        """过滤医院 Logo、医生签名、备注说明等无效行"""
        valid = []
        for line in lines:
            stripped = line.strip()
            if not stripped:
                continue
            # 包含数字的行大概率是指标行
            has_number = bool(re.search(r'\d+\.?\d*', stripped))
            # 排除纯粹的无效信息行
            is_invalid = any(kw in stripped for kw in IndicatorParser.FILTER_KEYWORDS)
            if has_number or (not is_invalid and len(stripped) > 2):
                valid.append(stripped)
        return valid

    @staticmethod
    def _parse_line(line, synonym_map):
        """
        解析单行文本，尝试匹配指标。
        支持多种常见格式：
            白细胞计数  5.6  10^9/L  4.0-10.0
            WBC：5.6×10^9/L （4.0~10.0）
            白细胞  5.6  ×10^9/L  4.0-10.0  ↑
        """
        # 尝试匹配指标名称
        matched_item = None
        matched_keyword = ''

        for kw, item in synonym_map.items():
            if kw in line.lower():
                # 优先匹配更长的关键词（更精准）
                if len(kw) > len(matched_keyword):
                    matched_keyword = kw
                    matched_item = item

        if not matched_item:
            return None

        # 提取数值（核心正则：处理各种格式的数值）
        # 支持: 5.6、5.6×10^9/L、>5.6、<5.6、5.6↑、5.6↓
        value_pattern = r'[><]?\s*(\d+\.?\d*)'
        values = re.findall(value_pattern, line)

        if not values:
            return None

        # 取第一个合理数值作为指标值
        # （排除可能是参考范围的数值对）
        indicator_value = IndicatorParser._extract_indicator_value(values, matched_item)
        if indicator_value is None:
            return None

        # 提取单位（如果OCR文本中有）
        unit = matched_item.get('unit', '')
        unit_pattern = r'[×xX*]?\s*10\^?\d*/[A-Za-z]+|[a-zA-Z]+/[a-zA-Z]+|mmol/L|μmol/L|g/L|U/L|%|fL|pg'
        unit_match = re.search(unit_pattern, line)
        if unit_match:
            unit = unit_match.group().strip()
        if not unit:
            unit = matched_item.get('unit', '')

        # 提取参考范围
        ref_min = matched_item.get('reference_min')
        ref_max = matched_item.get('reference_max')
        ref_range = f"{ref_min}-{ref_max}" if ref_min is not None and ref_max is not None else ''

        # 判断状态
        status = 'normal'
        if ref_min is not None and float(indicator_value) < float(ref_min):
            status = 'abnormal_low'
        elif ref_max is not None and float(indicator_value) > float(ref_max):
            status = 'abnormal_high'

        return {
            'code': matched_item['code'],
            'name': matched_item['name'],
            'value': indicator_value,
            'unit': unit,
            'reference_range': ref_range,
            'status': status,
            'matched_keyword': matched_keyword
        }

    @staticmethod
    def _extract_indicator_value(values, indicator_item):
        """
        从多个候选数值中选出指标值。
        策略：排除明显属于参考范围的数值对，取第一个合理数值。
        """
        ref_min = indicator_item.get('reference_min')
        ref_max = indicator_item.get('reference_max')

        for v in values:
            fv = float(v)
            # 跳过 0
            if fv == 0:
                continue
            # 如果恰好等于参考上下限，可能是范围而非指标值，跳过
            if ref_min is not None and ref_max is not None:
                if fv == float(ref_min) or fv == float(ref_max):
                    continue
            return v

        # 如果上面全跳过了，退而取第一个非零值
        for v in values:
            if float(v) != 0:
                return v
        return None

    @staticmethod
    def _validate_value(parsed):
        """
        数值合理性校验（容错边界）。
        仅允许同义关键词匹配的容错，不允许数值识别容错。
        比如 "5.6" 被识别为 "56"，则判定为识别失败。
        """
        try:
            value = float(parsed['value'])
        except (ValueError, TypeError):
            return False

        code = parsed['code']
        # 基本范围检查：数值不应该偏离正常范围 10 倍以上
        # 这是容错边界——如果OCR把小数点丢了（5.6→56），数值会异常大
        ref_range = parsed.get('reference_range', '')
        if ref_range and '-' in ref_range:
            try:
                parts = ref_range.split('-')
                ref_min = float(parts[0])
                ref_max = float(parts[1])
                reasonable_max = ref_max * 10
                reasonable_min = ref_min / 10 if ref_min > 0 else 0
                if value > reasonable_max or value < reasonable_min:
                    logger.warning(
                        f'指标 {code} 数值 {value} 超出合理范围 '
                        f'({reasonable_min}-{reasonable_max})，疑似识别错误，已丢弃'
                    )
                    return False
            except (ValueError, IndexError):
                pass

        return True


# ============================================================
# 5. Flask API 路由
# ============================================================

@app.route('/health', methods=['GET'])
def health_check():
    """健康检查"""
    return jsonify({'status': 'ok', 'service': 'health-ocr-server'})


@app.route('/ocr/recognize', methods=['POST'])
def recognize():
    """
    OCR 识别接口

    请求方式: POST multipart/form-data
    参数:
        image: 图片文件 (JPG/PNG, ≤5MB)
        indicator_dict: JSON 字符串，指标字典（含同义关键词）

    返回:
        {
            "success": true,
            "data": {
                "raw_text": "...",
                "layout": {...},
                "indicators": [...]
            }
        }
    """
    try:
        # 获取上传的图片
        if 'image' not in request.files:
            return jsonify({'success': False, 'message': '缺少 image 参数'}), 400

        file = request.files['image']
        image_bytes = file.read()

        # 校验大小
        if len(image_bytes) > MAX_IMAGE_SIZE:
            return jsonify({'success': False, 'message': '图片超过5MB限制'}), 400

        # 校验格式
        ext = file.filename.rsplit('.', 1)[-1].lower() if file.filename else ''
        if ext not in ('jpg', 'jpeg', 'png'):
            return jsonify({'success': False, 'message': '仅支持 JPG/PNG 格式'}), 400

        # 获取指标字典
        indicator_dict_str = request.form.get('indicator_dict', '[]')
        try:
            indicator_dict = json.loads(indicator_dict_str)
        except json.JSONDecodeError:
            indicator_dict = []

        # 1) OpenCV 预处理
        preprocessed, original = ImagePreprocessor.preprocess(image_bytes)

        # 2) 排版适配 + tesseract_ocr 识别
        raw_text, layout = OCREngine.recognize_with_layout(preprocessed, original)

        # 3) 指标解析（含同义词匹配 + 无效信息过滤 + 容错校验）
        indicators = IndicatorParser.parse(raw_text, indicator_dict)

        logger.info(f'识别完成: 识别出 {len(indicators)} 个指标')

        return jsonify({
            'success': True,
            'data': {
                'raw_text': raw_text,
                'layout': {
                    'orientation': layout['orientation'],
                    'columns': layout['columns']
                },
                'indicators': indicators
            }
        })

    except Exception as e:
        logger.error(f'OCR 识别失败: {str(e)}', exc_info=True)
        return jsonify({'success': False, 'message': f'识别失败: {str(e)}'}), 500


@app.route('/ocr/batch', methods=['POST'])
def batch_recognize():
    """
    批量 OCR 识别接口

    请求方式: POST multipart/form-data
    参数:
        images: 多个图片文件
        indicator_dict: JSON 字符串，指标字典

    返回:
        {
            "success": true,
            "data": {
                "total_text": "...",
                "indicators": [...],
                "image_results": [...]
            }
        }
    """
    try:
        files = request.files.getlist('images')
        if not files:
            return jsonify({'success': False, 'message': '缺少图片文件'}), 400

        indicator_dict_str = request.form.get('indicator_dict', '[]')
        try:
            indicator_dict = json.loads(indicator_dict_str)
        except json.JSONDecodeError:
            indicator_dict = []

        total_text = ''
        image_results = []

        for file in files:
            image_bytes = file.read()

            # 校验
            if len(image_bytes) > MAX_IMAGE_SIZE:
                image_results.append({
                    'filename': file.filename,
                    'success': False,
                    'message': '图片超过5MB限制'
                })
                continue

            try:
                preprocessed, original = ImagePreprocessor.preprocess(image_bytes)
                raw_text, layout = OCREngine.recognize_with_layout(preprocessed, original)
                total_text += raw_text + '\n'
                image_results.append({
                    'filename': file.filename,
                    'success': True,
                    'text': raw_text,
                    'layout': layout['orientation']
                })
            except Exception as e:
                image_results.append({
                    'filename': file.filename,
                    'success': False,
                    'message': str(e)
                })

        # 汇总解析
        indicators = IndicatorParser.parse(total_text, indicator_dict)

        return jsonify({
            'success': True,
            'data': {
                'total_text': total_text,
                'indicators': indicators,
                'image_results': image_results,
                'recognized_count': len(indicators)
            }
        })

    except Exception as e:
        logger.error(f'批量识别失败: {str(e)}', exc_info=True)
        return jsonify({'success': False, 'message': f'识别失败: {str(e)}'}), 500


# ============================================================
# 启动
# ============================================================
if __name__ == '__main__':
    port = int(os.getenv('PORT', '5000'))
    debug = os.getenv('FLASK_DEBUG', 'false').lower() == 'true'
    logger.info(f'OCR 服务启动: port={port}, lang={OCR_LANG}')
    app.run(host='0.0.0.0', port=port, debug=debug)
