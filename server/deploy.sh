#!/bin/bash
# ===== 腾讯云轻量服务器部署脚本 =====
# 在服务器上执行此脚本

set -e

echo "===== 1. 安装 Node.js ====="
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi
echo "Node.js版本: $(node -v)"

echo "===== 2. 安装 Nginx ====="
if ! command -v nginx &> /dev/null; then
    sudo apt-get update
    sudo apt-get install -y nginx
fi

echo "===== 3. 安装 PM2 ====="
if ! command -v pm2 &> /dev/null; then
    sudo npm install -g pm2
fi

echo "===== 4. 创建目录 ====="
sudo mkdir -p /var/www/health-admin/dist
sudo mkdir -p /var/www/health-admin/server

echo "===== 5. 部署前端 ====="
echo "请手动上传 admin-web/dist/ 内容到 /var/www/health-admin/dist/"
echo "  scp -r admin-web/dist/* root@服务器IP:/var/www/health-admin/dist/"

echo "===== 6. 部署后端 ====="
echo "请手动上传 server/ 内容到 /var/www/health-admin/server/"
echo "  scp -r server/* root@服务器IP:/var/www/health-admin/server/"

echo "===== 7. 安装后端依赖 ====="
cd /var/www/health-admin/server
npm install --production

echo "===== 8. 配置 Nginx ====="
sudo cp nginx.conf /etc/nginx/sites-available/health-admin
sudo ln -sf /etc/nginx/sites-available/health-admin /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

echo "===== 9. 启动后端服务 ====="
echo "请先编辑 ecosystem.config.js 填入腾讯云密钥"
echo "  vim ecosystem.config.js"
echo "然后启动:"
echo "  pm2 start ecosystem.config.js"
echo "  pm2 save"
echo "  pm2 startup"

echo "===== 部署完成 ====="
echo "访问 http://服务器IP 即可使用管理后台"
echo "默认账号: admin / admin123"
