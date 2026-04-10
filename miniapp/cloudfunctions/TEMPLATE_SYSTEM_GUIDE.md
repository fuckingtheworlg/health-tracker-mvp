# 报告模板系统使用指南

## 系统概述

基于模板的智能解析系统可以适配不同医院的报告格式，支持多种报告样式和指标名称。

## 系统架构

```
用户上传图片
    ↓
腾讯云 OCR 识别
    ↓
识别报告类型（匹配医院模板）
    ↓
使用对应的模板提取指标
    ↓
返回识别结果
```

## 核心组件

### 1. TemplateManager（模板管理器）

**功能：**
- 从数据库加载所有激活的模板
- 根据识别的文本自动匹配报告类型
- 支持默认模板兜底

**方法：**
- `getTemplates()` - 获取所有激活的模板
- `identifyReportType(ocrText, templates)` - 识别报告类型

### 2. IndicatorExtractor（指标提取器）

**功能：**
- 使用智能算法提取指标数值
- 支持多种指标名称匹配（同义词）
- 自动验证数值合理性

**方法：**
- `extract(ocrText, template, indicatorDict)` - 提取所有指标
- `_extractIndicator(ocrText, template, item)` - 提取单个指标
- `_validateValue(value, item)` - 验证数值合理性

## 模板数据结构

```javascript
{
  template_id: 'template_001',
  template_name: '安徽省立医院血常规报告',
  hospital_patterns: ['安徽省立医院', '中国科学技术大学附属第一医院'],
  report_type: '血常规',
  is_active: 1,
  created_at: Date,
  updated_at: Date
}
```

**字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| `template_id` | String | 模板唯一标识 |
| `template_name` | String | 模板名称 |
| `hospital_patterns` | Array | 匹配医院名称的关键词数组 |
| `report_type` | String | 报告类型（血常规、肝功能等） |
| `is_active` | Number | 是否激活（1=激活，0=停用） |
| `created_at` | Date | 创建时间 |
| `updated_at` | Date | 更新时间 |

## 指标字典数据结构

```javascript
{
  code: 'WBC',
  name: '白细胞计数',
  synonyms: ['白细胞', 'WBC计数', '白细胞总数', 'WBC'],
  unit: '×10^9/L',
  referenceMin: 3.5,
  referenceMax: 9.5,
  category: '血常规'
}
```

**字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| `code` | String | 指标唯一代码 |
| `name` | String | 指标标准名称 |
| `synonyms` | Array | 同义词数组 |
| `unit` | String | 单位 |
| `referenceMin` | Number | 参考值下限 |
| `referenceMax` | Number | 参考值上限 |
| `category` | String | 指标分类 |

## 使用步骤

### 1. 初始化报告模板

```bash
# 在微信开发者工具中
1. 右键点击 cloudfunctions/initReportTemplates
2. 选择 "上传并部署：云端安装依赖（不上传node_modules）"
3. 点击 "云端测试" -> "运行测试"
```

### 2. 初始化指标字典

```bash
# 使用 resetIndicatorDict 云函数
1. 右键点击 cloudfunctions/resetIndicatorDict
2. 选择 "上传并部署：云端安装依赖（不上传node_modules）"
3. 点击 "云端测试" -> "运行测试"
```

### 3. 添加新的报告模板

在云开发控制台的数据库中，手动添加模板：

```javascript
{
  template_id: 'your_hospital_template',
  template_name: 'XX医院血常规报告',
  hospital_patterns: ['XX医院', 'XX附属医院'],
  report_type: '血常规',
  is_active: 1,
  created_at: new Date(),
  updated_at: new Date()
}
```

### 4. 添加新的指标

在云开发控制台的数据库中，手动添加指标：

```javascript
{
  code: 'NEW_INDICATOR',
  name: '新指标名称',
  synonyms: ['同义词1', '同义词2', '缩写'],
  unit: '单位',
  referenceMin: 0,
  referenceMax: 100,
  category: '分类'
}
```

## 系统优势

### 1. 可扩展性
- 新增一种报告格式，只需添加一个模板
- 新增一个指标，只需添加到指标字典

### 2. 灵活性
- 支持多种医院名称匹配
- 支持指标同义词
- 自动数值验证和去重

### 3. 准确性
- 智能匹配算法，提高识别准确率
- 多重验证，减少误识别

### 4. 维护性
- 数据驱动，无需修改代码
- 配置化管理，易于维护

## 常见问题

### Q1: 为什么有些指标没有被识别？

A: 可能的原因：
1. 指标字典中没有该指标的同义词
2. OCR 识别的文本不够清晰
3. 数值超出了验证范围

解决方案：
1. 在指标字典中添加该指标的同义词
2. 确保上传的图片清晰
3. 调整数值验证范围

### Q2: 如何添加新的医院模板？

A:
1. 在 `report_templates` 集合中添加新模板
2. 设置 `hospital_patterns` 为医院名称的关键词
3. 设置 `is_active` 为 1

### Q3: 如何调整指标的同义词？

A:
1. 在 `indicator_dict` 集合中找到对应指标
2. 修改 `synonyms` 字段，添加新的同义词

## 后续优化方向

1. **模板编辑器** - 提供可视化模板编辑界面
2. **自动学习** - 根据用户反馈自动优化模板
3. **多语言支持** - 支持中英文报告
4. **批量导入** - 支持批量导入模板和指标
5. **模板分享** - 支持模板社区分享和下载

## 联系方式

如有问题，请联系开发团队。
