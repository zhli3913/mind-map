# 组件使用文档

本文档详细介绍了 AI Mind Map 项目中的核心组件及其使用方法。

## 核心组件

### 1. MindMap (`src/components/mindmap/MindMap.tsx`)

这是思维导图的核心组件，封装了 `simple-mind-map` 库。

**特点:**
- **自定义节点渲染**: 实现了 `customCreateNodeContent`，支持在节点中显示任务状态（颜色标签）、进度圆环、负责人图标等。
- **动态样式**: 根据任务优先级（High/Normal/Low）自动调整节点卡片的边框颜色和阴影效果（橙/蓝/绿）。

**Props:**

| 属性名 | 类型 | 默认值 | 说明 |
|Ref | `MindMapRef` | - | 暴露给父组件的方法引用 |
| `data` | `MindMapNode` | - | 根节点数据 |
| `layout` | `MindMapLayout` | `'mindMap'` | 布局模式 (mindMap, fishbone, timeline 等) |
| `readonly` | `boolean` | `false` | 是否开启只读模式 |
| `onNodeClick` | `(node: MindMapNode) => void` | - | 节点点击回调 |
| `onDataChange` | `(data: MindMapNode) => void` | - | 数据变更回调 |

**Ref 方法:**

- `getData()`: 获取当前导图数据。
- `exportAsPNG()`: 导出为 PNG 图片。
- `fitView()`: 适应画布视图。
- `zoomIn() / zoomOut()`: 缩放视图。

**示例:**

```tsx
import MindMap from './components/mindmap/MindMap';

const MyComponent = () => {
  const mindMapRef = useRef(null);
  
  return (
    <MindMap
      ref={mindMapRef}
      data={initialData}
      layout="mindMap"
      onNodeClick={(node) => console.log('Clicked:', node)}
    />
  );
};
```

### 2. MindMapProject (`src/components/MindMapProject.tsx`)

这是应用的主容器组件，集成了思维导图、工具栏、侧边栏面板和甘特图切换逻辑。

**主要功能:**

- **状态管理**: 维护当前选中的节点 (`selectedNodeId`)、导图数据 (`mindMapData`)。
- **视图切换**: 控制思维导图视图和甘特图视图的切换。
- **面板管理**: 控制右侧属性面板（任务、样式、结构等）的显示与隐藏。

### 3. GanttChart (`src/components/gantt/GanttChart.tsx`)

基于 `dhtmlx-gantt` 封装的甘特图组件。

**Props:**

| 属性名 | 类型 | 说明 |
| `tasks` | `GanttTask[]` | 甘特图任务数据数组 |
| `viewMode` | `'day' | 'week' | 'month'` | 视图粒度 |
| `onTaskClick` | `(id, task) => void` | 任务点击回调 |

## 功能面板组件 (`src/components/panels/`)

这些组件通常位于应用右侧侧边栏，用于编辑选中节点的属性。

### 1. TaskPanel (`TaskPanel.tsx`)

任务信息编辑面板。

- **功能**: 编辑任务状态、优先级、进度、执行人、起止时间等。
- **特点**:
    - 支持只读/编辑模式切换。
    - **新增**: 顶部显示只读的“节点类型”标签（如：任务节点、并行节点）。
    - 自动计算父任务进度。

### 2. TaskInputPanel (`TaskInputPanel.tsx`)

任务输入物（前置依赖）管理面板。

- **功能**: 添加、删除任务所需的输入资料（文档、代码、数据等）。

### 3. TaskOutputPanel (`TaskOutputPanel.tsx`)

任务输出物（交付物）管理面板。

- **功能**: 定义任务完成后的交付成果。

### 4. StructurePanel (`StructurePanel.tsx`)

布局结构切换面板。

- **功能**: 切换思维导图的布局算法（如逻辑结构图、组织结构图、鱼骨图等）。
- **特点**: 提供可视化的缩略图预览。

### 5. StylePanel (`StylePanel.tsx`)

节点样式编辑面板。

- **功能**: 修改节点的背景色、边框、字体大小等样式。

## 弹窗组件 (`src/components/modals/`)

### 1. CreateNodeModal

创建新节点的对话框。

- **输入**: 节点名称、节点类型（任务/普通节点）。
- **调用方式**: 通常通过右键菜单或工具栏触发。

### 2. DeleteNodeModal

删除节点的确认对话框。

## 类型定义 (`src/types/mindmap.ts`)

项目的所有核心类型定义均在此文件中，主要包括：

- `MindMapNode`: 导图节点结构。
- `TaskInfo`: 任务详细信息接口。
- `MindMapProps`: 组件属性定义。
