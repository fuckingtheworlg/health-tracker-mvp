# 健康指标管理微信小程序

基于微信云开发的健康指标管理小程序，支持OCR识别检查报告、数据可视化分析、会员订阅等功能。

## 功能特性

### 核心功能
- ✅ **微信一键登录** - 快速用户注册和登录
- ✅ **智能OCR识别** - 自动识别检查报告中的健康指标
- ✅ **数据可视化** - ECharts图表展示指标趋势
- ✅ **会员系统** - 月度/年度会员订阅
- ✅ **报告管理** - 上传、查看、编辑、删除报告

### 技术特性
- 🚀 **云开发架构** - 基于微信云开发，无需自建服务器
- 📊 **实时数据** - 云数据库实时同步
- 🔒 **权限控制** - 完善的会员权限管理
- 📱 **响应式设计** - 适配不同屏幕尺寸

## 快速开始

### 环境要求
- 微信开发者工具（最新版本）
- 微信小程序 AppID
- 已开通云开发服务

### 部署步骤

1. **克隆项目**
```bash
git clone <repository-url>
cd health-tracker-mvp/miniapp
```

2. **导入项目**
- 打开微信开发者工具
- 选择"导入项目"
- 选择项目目录
- 输入 AppID: `wxf0099fbc213d4173`

3. **配置云开发**
- 在开发者工具中打开云开发控制台
- 确保环境ID为: `cloud1-7gt2q0w43ce1795a`

4. **部署云函数**
```bash
# 在微信开发者工具中：
# 1. 右键点击 cloudfunctions 文件夹
# 2. 选择 "上传并部署：云端安装依赖"
# 3. 选择所有云函数进行部署
```

5. **初始化数据库**
```javascript
// 在云开发控制台执行以下代码
const db = wx.cloud.database()

// 运行数据库初始化
wx.cloud.callFunction({
  name: 'initDatabase',
  data: { adminKey: 'health_tracker_2025' }
})
```

6. **测试部署**
```javascript
// 在开发者工具控制台运行测试
const { runAllTests } = require('./test-deploy.js')
runAllTests()
```

## 项目结构

```
miniapp/
├── cloudfunctions/          # 云函数目录
│   ├── userLogin/          # 用户登录
│   ├── createReport/       # 创建报告
│   ├── ocrRecognition/     # OCR识别
│   ├── getReports/         # 获取报告列表
│   ├── checkSubscription/ # 检查订阅状态
│   └── ...                 # 其他云函数
├── pages/                  # 页面目录
│   ├── index/              # 首页
│   ├── upload/             # 上传页面
│   ├── report/             # 报告列表
│   └── profile/            # 个人中心
├── packageA/               # 分包A：报告相关
├── packageB/               # 分包B：会员相关
├── components/             # 公共组件
├── utils/                  # 工具函数
├── images/                 # 图片资源
└── app.js                  # 应用入口
```

## 云函数列表

| 云函数名称 | 功能描述 | 状态 |
|-----------|---------|------|
| userLogin | 用户登录注册 | ✅ |
| getUserInfo | 获取用户信息 | ✅ |
| updateUserInfo | 更新用户信息 | ✅ |
| createReport | 创建检查报告 | ✅ |
| ocrRecognition | OCR识别 | ✅ |
| getReports | 获取报告列表 | ✅ |
| getReportDetail | 获取报告详情 | ✅ |
| updateReport | 更新报告信息 | ✅ |
| deleteReport | 删除报告 | ✅ |
| checkSubscription | 检查订阅状态 | ✅ |
| getMembershipPlans | 获取会员套餐 | ✅ |
| createOrder | 创建订单 | ✅ |
| getOrders | 获取订单列表 | ✅ |
| cancelOrder | 取消订单 | ✅ |
| getPayParams | 获取支付参数 | ✅ |
| notifyExpiration | 会员到期提醒 | ✅ |
| sendNotification | 发送通知 | ✅ |
| initDatabase | 数据库初始化 | ✅ |

## 数据库设计

### 主要数据表

- **users** - 用户信息
- **reports** - 检查报告
- **indicators** - 指标数据
- **orders** - 订单信息
- **membership_plans** - 会员套餐
- **operation_logs** - 操作日志
- **notifications** - 通知消息
- **indicator_dict** - 指标字典

## 调试和测试

### 本地调试
1. 在开发者工具中打开调试模式
2. 设置断点进行调试
3. 查看控制台日志

### 云函数调试
```javascript
// 在云开发控制台进行云函数调试
wx.cloud.callFunction({
  name: 'testFunction',
  data: { test: 'data' }
})
```

### 性能测试
- 使用微信开发者工具的性能面板
- 监控云函数执行时间
- 检查网络请求性能

## 常见问题

### Q: 云函数调用失败
A: 检查云函数是否已部署，环境ID是否正确配置

### Q: 数据库查询权限错误
A: 检查数据库权限设置，确保用户有相应权限

### Q: OCR识别服务不可用
A: 确保OCR服务已配置并正常运行

### Q: 支付功能无法使用
A: 检查微信支付配置和商户号设置

## 技术栈

- **前端框架**: 微信小程序原生框架
- **后端服务**: 微信云开发
- **数据库**: 云数据库
- **存储服务**: 云存储
- **OCR服务**: Python tesseract
- **图表库**: ECharts for 小程序

## 版本信息

- 当前版本: v1.0.0
- 最后更新: 2025-03-09
- 兼容性: 微信基础库 2.32.3+

## 许可证

本项目仅供学习和演示使用。

## 联系方式

如有问题，请联系技术支持：support@health-tracker.com