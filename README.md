# 健康指标OCR管理系统（微信云服务体验版）

## 项目简介

一款基于微信小程序云开发的智能健康指标管理SaaS系统，通过**腾讯云OCR**识别医院检查报告，支持适配不同医院报告格式、数据可视化分析、会员付费等功能。

### 核心特性

- **高准确率OCR识别**：腾讯云OCR + 同义关键词匹配，识别率85-95%+
- **多医院格式适配**：基于指标字典同义关键词机制，兼容不同医院报告的指标命名差异
- **无效信息过滤**：自动过滤医院Logo、医生签名、备注说明等无关内容
- **数值容错校验**：自动检测OCR数值异常（如小数点丢失），确保数据准确性
- **批量图片上传**：单次最多10张报告图片，支持拍照和相册选择
- **数据可视化**：ECharts折线图/柱状图，参考范围红色虚线标注，趋势分析文字描述
- **会员系统**：月/年付费会员体系，微信支付
- **完整管理后台**：Vue + Element UI，指标字典管理、同义关键词批量导入导出

---

## 项目结构

```
health-tracker-mvp/
├── miniapp/                    # 微信小程序前端
│   ├── app.js                  # 小程序入口
│   ├── app.json                # 小程序配置（分包加载）
│   ├── pages/                  # 主包页面
│   │   ├── index/              # 首页（轮播图+公告+最近报告）
│   │   ├── upload/             # 上传页面（批量10张+格式校验+压缩）
│   │   ├── report/             # 报告列表
│   │   └── profile/            # 个人中心
│   ├── packageA/               # 分包A
│   │   └── pages/
│   │       ├── report-detail/  # 报告详情（手动修正+重新识别+去重）
│   │       ├── indicator/      # 指标编辑
│   │       └── chart/          # 图表分析（折线图/柱状图切换）
│   ├── packageB/               # 分包B
│   │   └── pages/
│   │       ├── member/         # 会员中心
│   │       ├── order/          # 订单列表
│   │       └── notice/         # 公告列表
│   ├── components/             # 组件
│   │   └── ec-canvas/          # ECharts图表组件
│   └── cloudfunctions/         # 云函数（22个）
│       ├── tencentOcr/         # 腾讯云OCR调用
│       ├── ocrRecognition/     # OCR识别核心（同义词匹配+过滤+校验）
│       ├── userLogin/          # 用户登录
│       ├── getUserStats/       # 用户统计（含指标编码列表）
│       ├── getIndicatorDict/   # 获取指标字典
│       ├── getIndicatorTrend/  # 获取指标趋势数据
│       ├── createReport/       # 创建报告
│       ├── getReports/         # 获取报告列表
│       ├── getReportDetail/    # 获取报告详情
│       ├── updateReport/       # 更新报告
│       ├── deleteReport/       # 删除报告
│       ├── exportReport/       # 导出报告
│       ├── addIndicator/       # 添加指标
│       ├── createOrder/        # 创建订单
│       ├── getOrders/          # 获取订单
│       ├── getMembershipPlans/ # 获取会员套餐
│       ├── checkSubscription/  # 检查订阅状态
│       ├── getAnnouncements/   # 获取公告
│       ├── getBanners/         # 获取轮播图
│       └── ...
│
├── admin-web/                  # Web管理后台（Vue + Element UI）
│   └── src/
│       ├── views/              # 9个管理页面
│       │   ├── Dashboard.vue   # 数据概览（含OCR识别率统计）
│       │   ├── Users.vue       # 用户管理
│       │   ├── Reports.vue     # 报告管理
│       │   ├── Indicators.vue  # 指标字典（同义关键词+批量导入导出）
│       │   ├── Membership.vue  # 会员套餐管理
│       │   ├── Orders.vue      # 订单管理
│       │   ├── Announcements.vue # 公告管理
│       │   ├── Banners.vue     # 轮播图管理
│       │   └── Settings.vue    # 系统设置
│       ├── router/             # 路由
│       └── store/              # 状态管理
│
├── ocr-server/                 # Python OCR服务（tesseract备用方案）
│   ├── app.py                  # Flask OCR服务
│   ├── Dockerfile
│   └── requirements.txt
│
└── database/
    └── schema.sql              # 数据库设计（11张表）
```

---

## 快速开始

### 1. 准备工作

- 注册微信小程序账号
- 开通微信云开发
- 安装微信开发者工具
- 注册腾讯云账号并开通OCR服务

### 2. 导入小程序

1. 打开微信开发者工具
2. 选择"导入项目"，选择 `miniapp` 目录
3. 填写AppID
4. 选择"云开发"环境

### 3. 配置腾讯云OCR

在微信开发者工具中：
1. 右键点击 `cloudfunctions/tencentOcr`
2. 选择"配置云函数" → "环境变量"
3. 添加：
   - `TENCENT_SECRET_ID`: 你的腾讯云SecretId
   - `TENCENT_SECRET_KEY`: 你的腾讯云SecretKey

### 4. 部署云函数

按顺序部署以下云函数（右键 → "上传并部署：云端安装依赖"）：
1. `tencentOcr`
2. `ocrRecognition`
3. 其他所有云函数

### 5. 初始化数据库

在云开发控制台创建以下集合：

| 集合名 | 说明 |
|--------|------|
| `users` | 用户信息 |
| `reports` | 报告记录 |
| `indicators` | 指标数据 |
| `indicator_dict` | 指标字典（含同义关键词） |
| `membership_plans` | 会员套餐 |
| `orders` | 订单记录 |
| `announcements` | 公告 |
| `banners` | 轮播图 |
| `system_configs` | 系统配置 |
| `operation_logs` | 操作日志 |

初始化 `indicator_dict` 数据参考 `database/schema.sql`。

---

## OCR 识别架构

```
用户上传图片(最多10张) → 云存储 → ocrRecognition 云函数
                                        ↓
                                调用 tencentOcr 云函数
                                        ↓
                                腾讯云通用印刷体OCR API
                                        ↓
                        返回文本块 → TextBlockMerger 按行合并
                                        ↓
                        TextFilter 过滤无效信息（医院名/医生签名/备注）
                                        ↓
                        IndicatorParser 同义关键词匹配
                            ↓                    ↓
                    从 indicator_dict        匹配指标字典
                    加载同义词映射           提取数值+单位
                                        ↓
                        _validateValue 数值合理性校验（10倍偏差检测）
                                        ↓
                                保存到 indicators 集合
```

### 同义关键词匹配示例

```json
{
  "code": "WBC",
  "name": "白细胞计数",
  "synonyms": ["白细胞", "WBC", "白细胞数", "White Blood Cell"]
}
```

不同医院报告中"白细胞计数"、"白细胞"、"WBC"均能正确匹配到同一指标。

---

## 性能指标

| 指标 | 数值 |
|------|------|
| OCR识别准确率 | 85-95% |
| 单张图片识别时间 | 2-5秒 |
| 图片最大尺寸 | 5MB |
| 支持格式 | JPG、PNG |
| 批量上传 | 最多10张 |
| 无效信息过滤 | 30+类关键词 |
| 数值容错检测 | 10倍偏差校验 |

---

## 更新日志

### v3.0.0 (2026-03-29) - 识别引擎重构版

**核心重构**：
- 重写 ocrRecognition 云函数，移植Python服务的同义词匹配逻辑
- 新增 TextFilter 无效信息过滤（30+类关键词）
- 新增 TextBlockMerger 文本块按坐标合并
- 新增数值合理性校验（10倍偏差检测，捕获OCR小数点丢失）
- 修复批量上传限制（统一为10张）
- 图表页动态显示用户实际拥有的指标项目
- 新增折线图/柱状图切换
- 新增趋势分析文字描述
- 报告详情页新增指标去重
- 管理后台指标管理修复编辑/删除使用唯一编码标识
- 管理后台新增指标编码和名称唯一性校验

### v2.0.0 (2025-03-28) - 短期方案版

- 集成腾讯云OCR，识别率提升至85-95%+
- 修复所有P0和P1严重问题
- 提高图片压缩质量至90%

### v1.0.0 (初始版本)

- 基于tesseract的开源OCR方案
- 基础功能实现

---

## 许可证

MIT License
