# RStudio AI Web 应用部署指南

本指南介绍如何将 RStudio AI Web 应用部署到 Web 服务器，使其他人可以访问使用。

## 部署选项

### 1. 静态托管服务（推荐）

由于这是一个 React 应用，您可以将其构建为静态文件并部署到各种静态托管服务：

#### Vercel（推荐）
1. 安装 Vercel CLI：
   ```bash
   npm i -g vercel
   ```

2. 登录 Vercel：
   ```bash
   vercel login
   ```

3. 构建并部署：
   ```bash
   cd rstudio-web
   npm install
   npm run build
   vercel --dir dist
   ```

#### Netlify
1. 构建项目：
   ```bash
   npm run build
   ```

2. 将 `dist` 目录中的文件上传到 Netlify

#### GitHub Pages
1. 构建项目：
   ```bash
   npm run build
   ```

2. 将 `dist` 目录的内容推送到 GitHub 仓库的 `gh-pages` 分支

### 2. 自托管

#### 构建项目
```bash
cd rstudio-web
npm install
npm run build
```

构建完成后，`dist` 目录包含所有静态文件。

#### 配置 Web 服务器

##### Nginx 配置示例：
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/rstudio-web/dist;
    index index.html;

    # SPA 路由支持
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 代理（如有需要）
    location /api/ {
        proxy_pass http://your-api-server/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

##### Apache 配置示例：
```apache
<VirtualHost *:80>
    ServerName your-domain.com
    DocumentRoot /path/to/rstudio-web/dist

    # SPA 路由支持
    RewriteEngine On
    RewriteBase /
    RewriteRule ^index\.html$ - [L]
    RewriteRule ^(.*)$ index.html [L]
</VirtualHost>
```

## 重要注意事项

### API 密钥管理
- 应用使用豆包（Doubao）API，每个用户需要自己的 API 密钥
- API 密钥在客户端存储，因此不适用于多用户共享场景
- 如需多用户支持，建议实现后端代理层

### CORS 和安全性
- 由于使用第三方 API，可能遇到 CORS 限制
- 建议在生产环境中使用后端代理来转发 API 请求

### 环境变量
如果需要配置环境变量，可在部署前创建 `.env` 文件：
```env
VITE_DOUBAO_API_URL=https://ark.cn-beijing.volces.com/api/v3/responses
VITE_DEFAULT_MODEL=doubao-seed-1-8-251228
```

## 构建命令

```bash
# 开发模式
npm run dev

# 构建生产版本
npm run build

# 预览构建结果
npm run preview
```

## 故障排除

### 页面空白
- 检查浏览器控制台是否有错误
- 确认静态资源路径是否正确

### API 调用失败
- 检查网络面板中的请求
- 确认 API 密钥是否有效
- 验证跨域设置

### 路由问题
- 确认服务器配置支持 SPA 路由
- 检查 404 错误是否因路由刷新导致