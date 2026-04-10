// PM2 配置模板 - 复制为 ecosystem.config.js 后填入真实密钥
module.exports = {
  apps: [{
    name: 'health-admin-api',
    script: 'app.js',
    instances: 1,
    autorestart: true,
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
      TCB_ENV: 'your-cloudbase-env-id',
      SECRET_ID: 'your-tencent-secret-id',
      SECRET_KEY: 'your-tencent-secret-key',
      JWT_SECRET: 'your-jwt-secret',
      ADMIN_USER: 'admin',
      ADMIN_PASS: 'change-this-password'
    }
  }]
}
