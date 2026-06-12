#!/bin/bash

# 接口自动化平台后端服务启动脚本

echo "======================================"
echo "  接口自动化平台 - 后端服务启动"
echo "======================================"
echo ""

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    echo "❌ 错误：未检测到 Node.js，请先安装 Node.js"
    exit 1
fi

echo "✅ Node.js 版本：$(node -v)"
echo "✅ npm 版本：$(npm -v)"
echo ""

# 安装依赖
if [ ! -d "node_modules" ]; then
    echo "📦 正在安装依赖..."
    npm install
fi

# 检查环境变量配置
if [ ! -f ".env" ]; then
    echo "⚠️  警告：未找到 .env 文件，将使用默认配置"
    echo "   建议创建 .env 文件配置 PORT 等环境变量"
fi

# 启动服务
echo "🚀 启动后端服务..."
echo "📍 服务端口：3000"
echo "📍 健康检查：http://localhost:3000/health"
echo "ℹ️  如需初始化数据库表结构，请执行：npm run init-db"
echo ""

npm start
