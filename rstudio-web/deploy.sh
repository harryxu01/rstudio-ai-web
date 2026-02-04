#!/bin/bash
# 构建和部署脚本

echo "开始构建 RStudio AI Web 应用..."

# 检查是否安装了 Node.js
if ! command -v node &> /dev/null; then
    echo "错误: Node.js 未安装，请先安装 Node.js"
    exit 1
fi

# 检查是否安装了 npm
if ! command -v npm &> /dev/null; then
    echo "错误: npm 未安装，请先安装 Node.js"
    exit 1
fi

# 进入项目目录
cd rstudio-web

echo "安装依赖..."
npm install

echo "构建项目..."
npm run build

echo "构建完成！"
echo "构建文件位于 ./dist 目录中"
echo ""
echo "要部署到 Vercel，请运行："
echo "  cd dist"
echo "  vercel --public"
echo ""
echo "要部署到 Netlify，请上传 dist 目录中的所有文件"
echo "要部署到 GitHub Pages，请推送 dist 目录内容到 gh-pages 分支"