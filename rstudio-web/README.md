# RStudio AI Web

这是一个复刻 R Studio 界面的专业数据分析工具，集成了 AI 助手、电子表格和图表编辑功能。

## 特性

- **AI 助手**: 集成豆包 AI，支持数据分析和指令操作
- **电子表格**: 基于 AG Grid 的高性能电子表格组件
- **图表编辑**: 基于 ECharts 的可视化图表编辑器
- **四面板布局**: 类似 R Studio 的经典四面板界面
- **数据导入**: 支持 Excel/CSV 文件导入

## 技术栈

- React 19
- TypeScript
- Vite
- AG Grid
- ECharts
- HyperFormula
- Zustand (状态管理)
- dnd-kit (拖放功能)
- Ant Design Icons

## 快速开始

### 本地开发

1. 安装依赖：
```bash
npm install
```

2. 启动开发服务器：
```bash
npm run dev
```

3. 访问 `http://localhost:5173`

### 构建生产版本

```bash
npm run build
```

构建后的文件位于 `dist` 目录。

## 部署

### 部署到 Web 服务器

此应用可以部署到任何支持静态文件托管的服务：

- **Vercel**: 推荐，一键部署
- **Netlify**: 简单易用
- **GitHub Pages**: 免费选项
- **自托管**: 配置 Nginx/Apache

详细部署指南请参见 [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)

<!-- Trigger rebuild -->

### API 配置

应用使用豆包（Doubao）AI API，用户需要：

1. 访问 [火山引擎方舟平台](https://console.volcengine.com/ark)
2. 注册/登录账号
3. 在"API Key 管理"中创建新的 API Key
4. 在应用中配置 API Key

## 使用说明

### AI 助手功能

- 支持数据分析指令
- 可以读取表格数据并进行分析
- 支持基本的表格操作指令

### 电子表格功能

- 支持 Excel/CSV 文件导入
- 基础单元格编辑
- 公式计算（使用 HyperFormula）
- 多工作表管理

### 图表功能

- 拖放式图表编辑
- 支持多种图表类型
- 可视化数据展示

## 支持的指令

### 表格操作
- 设置单元格: "设置 A1 为 100" 或 "SET A1 100"
- 求和范围: "求和 A1:A10" 或 "SUM A1:A10"

### AI 分析
- 数据分析: "分析销售数据趋势"
- 生成图表: "根据数据生成柱状图"
- 设置图表: "设置图表类型为折线图"

## 项目结构

```
rstudio-web/
├── src/
│   ├── components/     # UI 组件
│   ├── modules/        # 功能模块
│   │   ├── AI/         # AI 助手
│   │   ├── Console/    # 控制台
│   │   ├── Spreadsheet/ # 电子表格
│   │   └── Chart/      # 图表
│   ├── stores/         # Zustand 状态管理
│   └── assets/         # 静态资源
```

## 贡献

欢迎提交 Issue 和 Pull Request 来改进此项目。

## 许可证

此项目仅供学习和参考使用。
