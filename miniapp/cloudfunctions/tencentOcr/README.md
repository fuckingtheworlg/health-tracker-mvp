# 腾讯云OCR密钥配置指南（安全方法）

## 安全方法：云开发控制台配置

### 步骤1：安装依赖

在 `miniapp/cloudfunctions/tencentOcr` 目录下执行：

```bash
cd cloudfunctions/tencentOcr
npm install
```

或者如果安装了 npm：

```bash
cd miniapp/cloudfunctions/tencentOcr
npm install
```

### 步骤2：上传并部署云函数

1. 打开微信开发者工具
2. 确保项目已打开 `miniapp` 目录
3. 右键点击 `cloudfunctions/tencentOcr` 文件夹
4. 选择 **"上传并部署：云端安装依赖（不上传node_modules）"**
5. 等待上传完成（可能需要1-2分钟）

### 步骤3：配置环境变量

#### 方法A：通过微信开发者工具

1. 点击工具栏的 **"云开发"** 按钮
2. 进入 **"云函数"** 页面
3. 找到 `tencentOcr` 云函数，点击 **"详情"**
4. 点击 **"配置"** → **"环境变量"**
5. 点击 **"添加变量"**，添加以下三个变量：

| 变量名 | 变量值 |
|--------|--------|
| `TENCENT_SECRET_ID` | 您的SecretId |
| `TENCENT_SECRET_KEY` | 您的SecretKey |
| `REGION` | `ap-guangzhou` |

6. 点击 **"保存"**

#### 方法B：通过腾讯云控制台

1. 登录 [微信云开发控制台](https://console.cloud.tencent.com/tcb)
2. 选择您的环境
3. 进入 **"云函数"** → **"函数列表"**
4. 找到 `tencentOcr` 函数，点击进入
5. 点击左侧 **"函数配置"** → **"环境变量"**
6. 添加上述三个环境变量
7. 点击 **"保存"**

### 步骤4：验证配置

1. 回到微信开发者工具
2. 点击"编译"或"预览"
3. 测试上传图片识别功能
4. 如果能正常识别，说明配置成功

---

## 为什么这样更安全？

✅ **密钥不在代码中** - 不会意外提交到 Git
✅ **云端管理** - 可以随时更新密钥，无需重新部署
✅ **团队协作友好** - 不同开发者可以使用不同的测试密钥
✅ **生产环境隔离** - 测试环境和生产环境可以使用不同密钥

---

## 常见问题

### Q1: 配置后仍然提示密钥错误？

**A:** 检查以下几点：
1. 环境变量名称是否完全一致（区分大小写）
2. SecretId 和 SecretKey 是否正确复制
3. 确认腾讯云OCR服务已开通
4. 尝试重新部署云函数

### Q2: 如何查看环境变量是否生效？

**A:** 
1. 在云函数日志中查看 `console.log` 输出
2. 或在云函数代码中添加调试日志查看环境变量值

### Q3: 忘记SecretKey怎么办？

**A:**
1. 登录 [腾讯云控制台](https://console.cloud.tencent.com/cam/capi)
2. 查看或重新创建访问密钥
3. 重新配置环境变量

---

## 下一步

配置完成后，您可以：
1. 测试OCR识别功能
2. 监控API调用次数和费用
3. 优化识别准确率
4. 部署到生产环境

需要帮助请参考：
- [腾讯云OCR文档](https://cloud.tencent.com/document/product/866)
- [微信云开发文档](https://developers.weixin.qq.com/miniprogram/dev/wxcloud/basis/getting-started.html)
