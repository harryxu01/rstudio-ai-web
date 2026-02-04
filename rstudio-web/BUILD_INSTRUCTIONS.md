# 构建说明

## 依赖安装

确保您的系统已安装：

- Node.js (版本 18 或更高)
- npm 或 yarn

## 本地开发

1. 安装依赖：
```bash
npm install
```

2. 启动开发服务器：
```bash
npm run dev
```

3. 访问 `http://localhost:5173`

## 生产构建

### 构建项目

```bash
npm run build
```

这将在 `dist` 目录中生成生产就绪的静态文件。

### 预览构建结果

```bash
npm run preview
```

这将启动一个本地服务器来预览构建结果。

## 部署到不同平台

### Vercel (推荐)

1. 安装 Vercel CLI：
```bash
npm i -g vercel
```

2. 登录并部署：
```bash
vercel
```

### Netlify

1. 构建项目：
```bash
npm run build
```

2. 上传 `dist` 目录到 Netlify 仪表板

### GitHub Pages

1. 构建项目：
```bash
npm run build
```

2. 将 `dist` 目录内容推送到 `gh-pages` 分支

## 环境配置

### 开发环境

项目使用 Vite 进行开发，支持热模块替换 (HMR)。

### 生产环境

- 所有资源将被优化和压缩
- JavaScript 和 CSS 将被捆绑
- 资源将被指纹标记以支持缓存

## 自定义配置

### 修改端口

在开发模式下，如果需要修改默认端口，可以在 `vite.config.ts` 中添加：

```ts
export default defineConfig({
  // ...
  server: {
    port: 3000, // 更改为您想要的端口
  },
})
```

### 环境变量

如果需要配置环境变量，可以创建 `.env` 文件：

```env
VITE_DOUBAO_API_URL=https://ark.cn-beijing.volces.com/api/v3/responses
VITE_DEFAULT_MODEL=doubao-seed-1-8-251228
```

## 故障排除

### 构建失败

1. 确保所有依赖都已正确安装：
```bash
npm install
```

2. 清除缓存并重新安装：
```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

### 本地开发问题

1. 确保 Node.js 版本符合要求
2. 检查防火墙设置是否阻止了开发服务器
3. 查看浏览器控制台是否有错误信息

### 部署问题

1. 确认 `dist` 目录包含所有必要的文件
2. 检查服务器配置是否支持 SPA 路由
3. 验证静态资源路径是否正确