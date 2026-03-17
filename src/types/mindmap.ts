/**
 * 思维导图类型定义
 */

// ==================== 任务相关类型 ====================

/** 任务类型 */
export type TaskType = 'todo' | 'task';

/** 任务状态 */
export type TaskStatus = 'defining' | 'pending' | 'inProgress' | 'completed';

/** 任务重要度 */
export type TaskPriority = 'high' | 'normal' | 'low';

/** 任务重要度标签 */
export const TaskPriorityLabels: Record<TaskPriority, string> = {
  high: '高',
  normal: '中',
  low: '普通',
};

/** 任务重要度颜色 */
export const TaskPriorityColors: Record<TaskPriority, string> = {
  high: '#FAAD14',
  normal: '#1890FF',
  low: '#52C41A',
};

/** 任务层级 */
export type TaskLevel = 'L1' | 'L2' | 'L3' | 'L4';

/** 执行角色 */
export type TaskRole = 'manager' | 'developer' | 'designer' | 'tester' | 'reviewer';

/** 任务输入定义 */
export interface TaskInput {
  id: string;
  name: string;
  type: string; // e.g., 'text', 'file', etc.
  content: string;
}

/** 任务输出（交付物）定义 */
export interface TaskOutput {
  id: string;
  name: string;
  method: string; // 推荐执行方式
  fileType: string; // 文件类型
}

/** 任务信息接口 */
export interface TaskInfo {
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  progress: number; // 0-100

  // 新增字段
  level?: TaskLevel;
  role?: TaskRole;
  executor?: string; // 执行人
  weight?: number; // 权重值
  performance?: number; // 绩效值
  inputs?: TaskInput[]; // 任务输入列表
  outputs?: TaskOutput[]; // 任务输出（交付物）列表

  // 时间
  startDate?: string; // ISO 格式 YYYY-MM-DD
  endDate?: string;
  duration?: number; // 预计工时（小时）

  // 资源
  assignee?: string;
  creator?: string; // 创建者
  tags?: string[];
  deliverables?: string[]; // 交付物列表

  // 统计（由父组件计算）
  completedChildren?: number;
  totalChildren?: number;
}

// ==================== 节点样式 ====================

/** 节点样式接口 */
export interface MindMapNodeStyle {
  backgroundColor?: string;
  borderColor?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  color?: string;
  [key: string]: any;
}

// ==================== 核心节点模型 ====================

/**
 * 节点类型
 */
export type NodeType = 'task' | 'parallel' | 'serial' | 'condition' | 'rollback';

/**
 * 思维导图节点
 */
export interface MindMapNode {
  id: string;
  text: string;
  children?: MindMapNode[];
  collapsed?: boolean;

  // 节点类型
  nodeType?: NodeType;

  // 任务相关
  taskInfo?: TaskInfo;

  // 样式
  style?: MindMapNodeStyle;

  // 备注
  notes?: string;

  // 元数据（由父组件维护）
  createdAt?: number;
  updatedAt?: number;

  // 扩展属性
  [key: string]: any;
}

// ==================== MindMap 组件类型 ====================

/** 布局类型 */
export type MindMapLayout = 
  | 'mindMap' 
  | 'logicalStructure' 
  | 'organizationChart' 
  | 'timeline' 
  | 'catalogOrganization' 
  | 'fishbone' 
  | 'timeline2'
  | 'logicalStructureLeft'
  | 'verticalTimeline';

/** 性能配置 */
export interface MindMapPerformanceConfig {
  maxNodes?: number; // 最大节点数警告阈值，默认2000
  disableAnimation?: boolean; // 是否禁用动画
  enableVirtualization?: boolean; // 是否启用虚拟渲染
}

/** 插件配置 */
export interface MindMapPluginConfig {
  taskNode?: boolean; // 是否启用任务节点插件
  contextMenu?: boolean; // 是否启用右键菜单
}

/** MindMap 组件属性接口 */
export interface MindMapProps {
  // 数据
  data: MindMapNode; // 根节点数据
  selectedNodeId?: string; // 当前选中节点ID

  // 配置
  width?: number | string;
  height?: number | string;
  readonly?: boolean; // 只读模式
  layout?: MindMapLayout; // 布局类型
  theme?: string; // 主题
  themeConfig?: any; // 主题配置

  // 事件回调
  onNodeClick?: (node: MindMapNode) => void;
  onNodeDoubleClick?: (node: MindMapNode) => void;
  onNodeSelect?: (nodeId: string) => void;
  onNodeAdd?: (parentId: string, node: Partial<MindMapNode>) => void;
  onNodeAddBrother?: (parentId: string, node: Partial<MindMapNode>) => void;
  onNodeUpdate?: (nodeId: string, updates: Partial<MindMapNode>) => void;
  onNodeDelete?: (nodeId: string) => void;
  onNodeMove?: (nodeId: string, targetParentId: string, targetIndex?: number) => void;
  onBackgroundClick?: () => void; // 点击画布空白处
  onDataChange?: (data: MindMapNode) => void; // 任何数据变化后的整体数据

  // 性能配置
  performance?: MindMapPerformanceConfig;

  // 插件配置
  plugins?: MindMapPluginConfig;
}

/** MindMap 组件暴露的方法接口 */
export interface MindMapRef {
  getData: () => MindMapNode;
  setData: (data: MindMapNode) => void;
  getSelectedNode: () => MindMapNode | null;
  selectNode: (nodeId: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  fitView: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  undo: () => void;
  redo: () => void;
  exportAsPNG: () => Promise<Blob>;
  exportAsJSON: () => MindMapNode;

  // 节点操作
  addBrotherNode: () => void;
  addChildNode: () => void;
  deleteNode: () => void;

  // 节点样式
  getNodeStyle: () => MindMapNodeStyle | null;
  setNodeStyle: (style: Partial<MindMapNodeStyle>) => void;
}

// ==================== TaskNode 插件类型 ====================

/** 任务节点插件选项 */
export interface TaskNodePluginOptions {
  showProgress?: boolean; // 是否显示进度条
  showAssignee?: boolean; // 是否显示负责人图标
  priorityColors?: {
    // 自定义优先级颜色
    high: string;
    medium: string;
    low: string;
  };
  statusColors?: {
    // 自定义状态颜色
    'not-started': string;
    'in-progress': string;
    done: string;
    blocked: string;
  };
}

// ==================== TaskPanel 组件类型 ====================

/** TaskPanel 组件属性接口 */
export interface TaskPanelProps {
  // 当前选中节点，null表示无选中
  node: MindMapNode | null;

  // UI 配置
  visible?: boolean;
  title?: string;
  width?: number | string;

  // 编辑状态（由父组件控制）
  isEditing?: boolean;
  onToggleEdit?: () => void;

  // 事件回调
  onTaskInfoChange?: (nodeId: string, taskInfo: TaskInfo) => void;
  onNodeTextChange?: (nodeId: string, text: string) => void;
  onConvertToTask?: (nodeId: string) => void; // 转为任务
  onClose?: () => void;

  // 新建回调（用于TaskInputPanel和TaskOutputPanel）
  onAdd?: () => void;
}

// ==================== GanttChart 组件类型 ====================

/** 甘特图视图模式 */
export type GanttViewMode = 'day' | 'week' | 'month' | 'quarter';

/** 甘特图任务颜色配置 */
export interface GanttTaskColors {
  high?: string;
  medium?: string;
  low?: string;
  [key: string]: string | undefined;
}

/** 甘特图任务数据接口 */
export interface GanttTask {
  id: string;
  text: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;
  progress: number; // 0-1
  parent?: string; // 父任务ID
  priority?: TaskPriority;
  status?: TaskStatus;
  dependencies?: string[]; // 依赖的任务ID列表
  color?: string; // 自定义颜色
  [key: string]: any;
}

/** GanttChart 组件属性接口 */
export interface GanttChartProps {
  // 数据
  tasks: GanttTask[];

  // 配置
  width?: number | string;
  height?: number | string;
  viewMode?: GanttViewMode;
  readonly?: boolean;

  // 显示配置
  showTaskNames?: boolean;
  showProgress?: boolean;
  showDependencies?: boolean;
  showTooltip?: boolean;

  // 时间范围
  startDate?: string;
  endDate?: string;

  // 样式
  taskColors?: GanttTaskColors;

  // 事件回调
  onTaskClick?: (taskId: string, task: GanttTask) => void;
  onTaskDoubleClick?: (taskId: string, task: GanttTask) => void;
  onTaskUpdate?: (taskId: string, updates: Partial<GanttTask>) => void;
  onTaskProgressChange?: (taskId: string, progress: number) => void;
  onTaskDateChange?: (taskId: string, startDate: string, endDate: string) => void;
  onTaskDependencyAdd?: (fromTaskId: string, toTaskId: string) => void;
  onTaskDependencyRemove?: (fromTaskId: string, toTaskId: string) => void;
  onTasksChange?: (tasks: GanttTask[]) => void;

  // 加载状态
  loading?: boolean;
}

/** GanttChart 组件暴露的方法接口 */
export interface GanttChartRef {
  getTasks: () => GanttTask[];
  setTasks: (tasks: GanttTask[]) => void;
  setViewMode: (mode: GanttViewMode) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  fitToScreen: () => void;
  exportAsPNG: () => Promise<Blob>;
  exportAsPDF: () => Promise<Blob>;
}
