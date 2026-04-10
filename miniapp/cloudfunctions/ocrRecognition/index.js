const cloud = require('wx-server-sdk')
const crypto = require('crypto')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

// ===== 腾讯云密钥（体验版硬编码，上线前改为环境变量） =====
const SECRET_ID = process.env.TENCENT_SECRET_ID || ''
const SECRET_KEY = process.env.TENCENT_SECRET_KEY || ''

// ===== 直接调用腾讯云OCR API（不依赖SDK） =====
function callTencentOCR(imageBase64) {
  return new Promise((resolve, reject) => {
    const service = 'ocr'
    const host = 'ocr.tencentcloudapi.com'
    const action = 'GeneralBasicOCR'
    const version = '2018-11-19'
    const region = 'ap-guangzhou'

    const payload = JSON.stringify({ ImageBase64: imageBase64 })
    const timestamp = Math.floor(Date.now() / 1000)
    const dateStr = new Date(timestamp * 1000).toISOString().split('T')[0]

    // TC3-HMAC-SHA256 签名
    const hashedPayload = crypto.createHash('sha256').update(payload).digest('hex')
    const httpRequestMethod = 'POST'
    const canonicalUri = '/'
    const canonicalQueryString = ''
    const canonicalHeaders = `content-type:application/json\nhost:${host}\nx-tc-action:${action.toLowerCase()}\n`
    const signedHeaders = 'content-type;host;x-tc-action'
    const canonicalRequest = `${httpRequestMethod}\n${canonicalUri}\n${canonicalQueryString}\n${canonicalHeaders}\n${signedHeaders}\n${hashedPayload}`

    const credentialScope = `${dateStr}/${service}/tc3_request`
    const hashedCanonicalRequest = crypto.createHash('sha256').update(canonicalRequest).digest('hex')
    const stringToSign = `TC3-HMAC-SHA256\n${timestamp}\n${credentialScope}\n${hashedCanonicalRequest}`

    const secretDate = crypto.createHmac('sha256', 'TC3' + SECRET_KEY).update(dateStr).digest()
    const secretService = crypto.createHmac('sha256', secretDate).update(service).digest()
    const secretSigning = crypto.createHmac('sha256', secretService).update('tc3_request').digest()
    const signature = crypto.createHmac('sha256', secretSigning).update(stringToSign).digest('hex')

    const authorization = `TC3-HMAC-SHA256 Credential=${SECRET_ID}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`

    const options = {
      hostname: host,
      method: 'POST',
      path: '/',
      headers: {
        'Content-Type': 'application/json',
        'Host': host,
        'X-TC-Action': action,
        'X-TC-Version': version,
        'X-TC-Region': region,
        'X-TC-Timestamp': String(timestamp),
        'Authorization': authorization
      }
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', chunk => { data += chunk })
      res.on('end', () => {
        try {
          const result = JSON.parse(data)
          if (result.Response && result.Response.Error) {
            reject(new Error(result.Response.Error.Message))
          } else {
            resolve(result.Response)
          }
        } catch (e) {
          reject(new Error('解析响应失败: ' + data.substring(0, 200)))
        }
      })
    })

    req.on('error', reject)
    req.write(payload)
    req.end()
  })
}

// ===== 无效信息过滤 =====
const FILTER_KEYWORDS = [
  '医院', '医生', '签名', '审核', '打印', '报告单', '检验科',
  '条码', '备注', '说明', '声明', '温馨提示', '注意事项',
  '地址', '电话', '送检', '标本', '采集', '科室', '床号',
  '门诊号', '住院号', '盖章', '仅供参考', '检验者', '审核者',
  '样本类型', '采样时间', '接收时间', '报告时间',
  '姓名', '性别', '年龄', '病历号', '就诊卡号',
  '申请科室', '申请医生', '临床诊断', '送检医生', '诊断'
]

function filterLines(lines) {
  return lines.map(l => l.trim()).filter(l => l && l.length >= 1)
}

// ===== 同义词匹配解析器 =====
function buildSynonymMap(indicatorDict) {
  const map = {}
  for (const item of indicatorDict) {
    const code = item.indicator_code || item.code || ''
    const name = item.indicator_name || item.name || ''
    const unit = item.unit || ''
    const refMin = item.reference_min
    const refMax = item.reference_max
    const synonyms = item.synonyms || []
    if (item.is_active === 0) continue

    const normalized = { code, name, unit, reference_min: refMin, reference_max: refMax }
    const allKw = [...synonyms, name, code].filter(k => k && k.trim())
    for (const kw of allKw) {
      map[kw.trim().toLowerCase()] = normalized
    }
  }
  return map
}

function parseIndicators(text, indicatorDict) {
  const synonymMap = buildSynonymMap(indicatorDict)
  const rawLines = text.split('\n').map(l => l.trim()).filter(l => l)

  console.log(`原始行数: ${rawLines.length}`)

  // 策略1: 先尝试将相邻行合并（处理"指标名\n数值\n参考范围"的多行格式）
  const mergedLines = mergeAdjacentLines(rawLines)
  console.log(`合并后行数: ${mergedLines.length}`)

  // 策略2: 同时用原始文本按行解析
  let results = extractFromLines(mergedLines, synonymMap)

  // 如果合并策略结果不够，用原始行补充
  if (results.length < 3) {
    console.log(`合并解析得到 ${results.length} 个，尝试原始行补充...`)
    const existingCodes = new Set(results.map(r => r.code))
    const extra = extractFromLines(rawLines, synonymMap, existingCodes)
    results = results.concat(extra)
  }

  console.log(`最终解析: ${results.length} 个指标`)
  return results
}

// 将相邻行合并为完整的指标行
// 处理格式: "*肌酐(CREA)\n91\n57-97umol/L"
function mergeAdjacentLines(lines) {
  const merged = []
  let i = 0
  while (i < lines.length) {
    let combined = lines[i]
    // 如果当前行包含指标名（含括号或中文），向后看2-3行合并数值和范围
    if (/[\u4e00-\u9fa5]/.test(combined) && /[A-Za-z]/.test(combined)) {
      let j = i + 1
      while (j < lines.length && j <= i + 3) {
        const next = lines[j]
        // 下一行是纯数值或参考范围，合并进来
        if (/^\d/.test(next) || /^\*?\d/.test(next) || /^[><↑↓]/.test(next) || /^\d+\.?\d*\s*[-~]/.test(next)) {
          combined += '  ' + next
          j++
        } else {
          break
        }
      }
      merged.push(combined)
      i = j
    } else {
      merged.push(combined)
      i++
    }
  }
  return merged
}

function extractFromLines(lines, synonymMap, skipCodes) {
  const results = []
  const matched = skipCodes ? new Set(skipCodes) : new Set()

  for (const line of lines) {
    const lineLower = line.toLowerCase()
    let bestItem = null
    let bestKw = ''

    for (const [kw, item] of Object.entries(synonymMap)) {
      if (lineLower.includes(kw) && kw.length > bestKw.length) {
        bestKw = kw
        bestItem = item
      }
    }

    if (!bestItem || matched.has(bestItem.code)) continue

    // 从整行中提取所有数值
    const values = []
    const re = /[><]?\s*(\d+\.?\d*)/g
    let m
    while ((m = re.exec(line)) !== null) values.push(m[1])
    if (values.length === 0) continue

    // 取第一个不等于参考范围边界的非零值
    let val = null
    for (const v of values) {
      const fv = parseFloat(v)
      if (fv === 0 || isNaN(fv)) continue
      if (bestItem.reference_min != null && bestItem.reference_max != null) {
        if (fv === parseFloat(bestItem.reference_min) || fv === parseFloat(bestItem.reference_max)) continue
      }
      val = v
      break
    }
    if (!val) {
      for (const v of values) { if (parseFloat(v) !== 0) { val = v; break } }
    }
    if (!val) continue

    // 10倍偏差校验
    const fVal = parseFloat(val)
    if (bestItem.reference_min != null && bestItem.reference_max != null) {
      const rMax = parseFloat(bestItem.reference_max) * 10
      const rMin = parseFloat(bestItem.reference_min) > 0 ? parseFloat(bestItem.reference_min) / 10 : 0
      if (fVal > rMax || fVal < rMin) {
        console.log(`校验失败: ${bestItem.code} = ${fVal}, 范围 ${rMin}-${rMax}`)
        continue
      }
    }

    let status = 'normal'
    if (bestItem.reference_min != null && fVal < parseFloat(bestItem.reference_min)) status = 'abnormal_low'
    else if (bestItem.reference_max != null && fVal > parseFloat(bestItem.reference_max)) status = 'abnormal_high'

    matched.add(bestItem.code)
    results.push({
      code: bestItem.code,
      name: bestItem.name,
      value: val,
      unit: bestItem.unit,
      referenceMin: bestItem.reference_min,
      referenceMax: bestItem.reference_max,
      referenceRange: (bestItem.reference_min != null && bestItem.reference_max != null) ? `${bestItem.reference_min}-${bestItem.reference_max}` : '',
      status,
      matchedKeyword: bestKw
    })
    console.log(`✓ ${bestItem.code} (${bestItem.name}) = ${val} ${bestItem.unit} [${status}]`)
  }

  return results
}

// ===== 主入口 =====
exports.main = async (event, context) => {
  let { imageUrls, userId, reportId } = event

  if (!imageUrls && reportId) {
    try {
      const r = await db.collection('reports').doc(reportId).get()
      if (r.data && r.data.image_urls) {
        imageUrls = r.data.image_urls
        userId = r.data.user_id
      } else {
        return { success: false, message: '未找到报告数据' }
      }
    } catch (e) {
      return { success: false, message: '获取报告失败: ' + e.message }
    }
  }

  if (!imageUrls || imageUrls.length === 0) {
    return { success: false, message: '请提供图片' }
  }

  try {
    // 加载指标字典
    const dictRes = await db.collection('indicator_dict').where({ is_active: 1 }).limit(200).get()
    const indicatorDict = dictRes.data || []
    if (indicatorDict.length === 0) {
      return { success: false, message: '指标字典为空，请先初始化' }
    }
    console.log(`指标字典: ${indicatorDict.length} 个`)

    let allText = ''

    // 逐张图片OCR
    for (let i = 0; i < imageUrls.length; i++) {
      try {
        console.log(`下载图片 ${i + 1}/${imageUrls.length}...`)
        const dl = await cloud.downloadFile({ fileID: imageUrls[i] })
        const base64 = dl.fileContent.toString('base64')
        console.log(`图片大小: ${Math.round(base64.length / 1024)}KB，调用OCR...`)

        const ocrResp = await callTencentOCR(base64)
        const detections = ocrResp.TextDetections || []
        console.log(`识别到 ${detections.length} 个文本块`)

        const text = detections.map(d => d.DetectedText).join('\n')
        allText += text + '\n'
      } catch (e) {
        console.error(`图片 ${i + 1} 失败:`, e.message)
        continue
      }
    }

    if (!allText.trim()) {
      return { success: false, message: '未能识别到文本，请确保图片清晰后重试' }
    }

    console.log('=== OCR文本(前300字) ===')
    console.log(allText.substring(0, 300))

    // 解析指标
    const indicators = parseIndicators(allText, indicatorDict)
    const abnormalCount = indicators.filter(i => i.status !== 'normal').length

    // 保存到数据库
    let saveError = null
    let savedCount = 0
    if (reportId) {
      // 更新报告状态
      try {
        const updateData = {
          ocr_status: indicators.length > 0 ? 'completed' : 'failed',
          total_items: indicators.length,
          abnormal_items: abnormalCount,
          updated_at: new Date()
        }
        // ocr_result 需要整体替换（不能在null上设子字段）
        updateData.ocr_result = allText.substring(0, 5000)
        await db.collection('reports').doc(reportId).update({ data: updateData })
        console.log('报告状态更新成功')
      } catch (e) {
        saveError = '更新报告失败: ' + e.message
        console.error(saveError)
      }

      // 逐个保存指标
      for (const ind of indicators) {
        try {
          await db.collection('indicators').add({
            data: {
              report_id: reportId,
              user_id: userId || '',
              indicator_code: ind.code,
              indicator_name: ind.name,
              indicator_value: String(ind.value),
              unit: ind.unit,
              reference_range: ind.referenceRange,
              status: ind.status,
              is_manual: 0,
              original_value: String(ind.value),
              created_at: new Date(),
              updated_at: new Date()
            }
          })
          savedCount++
        } catch (e) {
          saveError = '保存指标失败: ' + e.message + ' (指标: ' + ind.code + ')'
          console.error(saveError)
          break
        }
      }
      console.log(`保存完成: ${savedCount}/${indicators.length}`)
    }

    return {
      success: indicators.length > 0,
      message: indicators.length > 0 ? `识别到 ${indicators.length} 个指标，保存 ${savedCount} 个` : '未能识别到有效指标',
      data: {
        reportId,
        indicatorCount: indicators.length,
        abnormalCount,
        savedCount,
        saveError,
        indicators,
        rawText: allText,
        recognizedAt: new Date()
      }
    }
  } catch (e) {
    console.error('OCR失败:', e)
    return { success: false, message: 'OCR识别失败: ' + e.message }
  }
}
