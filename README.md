# AI Mind Map (智能思维导图)

AI Mind Map 是一个基于 React 和 TypeScript 构建的高级思维导图应用，集成了任务管理、甘特图视图和丰富的节点自定义功能。它旨在为项目管理和任务规划提供直观的可视化工具。

## ✨ 主要特性

- **思维导图编辑**: 支持节点的增删改查、拖拽、样式自定义。
- **多种布局结构**: 支持标准导图、逻辑结构、组织结构图、鱼骨图、时间轴等多种布局。
- **任务管理集成**:
    - 每个节点可关联任务信息（状态、优先级、进度、执行人、时间等）。
    - 任务状态可视化（颜色标记、进度圆环）。
    - 支持任务输入/输出（交付物）管理。
- **甘特图视图**: 自动将思维导图节点转换为甘特图，支持时间维度的项目管理。
- **现代化 UI**: 基于 Ant Design 的现代化界面，支持亮色/暗色模式适配（基础）。
- **导入导出**: 支持导出为 JSON 数据和 PNG 图片。

## 🛠 技术栈

- **核心框架**: [React 18](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
- **构建工具**: [Vite](https://vitejs.dev/)
- **UI 组件库**: [Ant Design (antd)](https://ant.design/)
- **思维导图引擎**: [simple-mind-map](https://github.com/wanglin2/simple-mind-map)
- **甘特图引擎**: [dhtmlx-gantt](https://dhtmlx.com/docs/products/dhtmlxGantt/)
- **日期处理**: [Day.js](https://day.js.org/)

## 🚀 快速开始

### 环境要求

- Node.js >= 16.0.0
- npm 或 yarn

### 安装依赖

```bash
# 使用 npm
npm install

# 使用 yarn
yarn install
```

### 启动开发服务器

```bash
# 使用 npm
npm run dev

# 使用 yarn
yarn dev
```

启动后访问 `http://localhost:5173` 即可查看应用。

### 构建生产版本

```bash
# 使用 npm
npm run build

# 使用 yarn
yarn build
```

构建产物将输出到 `dist` 目录。

## 📂 项目结构

```
src/
├── assets/             # 静态资源（图片等）
├── components/         # React 组件
│   ├── gantt/          # 甘特图组件
│   ├── mindmap/        # 思维导图核心组件
│   ├── modals/         # 弹窗组件
│   └── panels/         # 侧边栏面板组件
├── data/               # 模拟数据
├── types/              # TypeScript 类型定义
├── utils/              # 工具函数
├── App.tsx             # 根组件
└── main.tsx            # 入口文件
```

## 📖 文档

- [组件使用文档](./docs/COMPONENTS.md)
- [部署文档](./docs/DEPLOY.md)
