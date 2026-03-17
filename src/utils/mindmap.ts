/**
 * 思维导图工具函数
 */

import dayjs from 'dayjs';
import type { MindMapNode, GanttTask, TaskInfo, TaskStatus } from '../types/mindmap';

/**
 * 计算工期（天数）
 */
export function calculateDuration(startDate?: string, endDate?: string): number | undefined {
  if (!startDate || !endDate) return undefined;
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  if (!start.isValid() || !end.isValid()) return undefined;
  // 计算天数差，包含开始当天
  const diff = end.diff(start, 'day');
  return diff >= 0 ? diff + 1 : 0;
}

/**
 * 根据子节点计算当前节点进度
 * 规则：所有子节点进度的平均值
 */
export function calculateProgressFromChildren(node: MindMapNode): number {
  if (!node.children || node.children.length === 0) {
    return node.taskInfo?.progress || 0;
  }

  let totalProgress = 0;
  let count = 0;

  for (const child of node.children) {
    if (child.taskInfo) {
      totalProgress += (child.taskInfo.progress || 0);
      count++;
    }
  }

  if (count === 0) return 0;
  return Math.round(totalProgress / count);
}

/**
 * 将 MindMapNode 树转换为 GanttTask 数组
 */
export function convertNodesToGanttTasks(node: MindMapNode, result: GanttTask[] = []): GanttTask[] {
  if (node.taskInfo) {
    const task: GanttTask = {
      id: node.id,
      text: node.text,
      start_date: node.taskInfo.startDate || '',
      end_date: node.taskInfo.endDate || '',
      progress: node.taskInfo.progress / 100,
      priority: node.taskInfo.priority,
      status: node.taskInfo.status,
    };
    result.push(task);
  }

  if (node.children && node.children.length > 0) {
    for (const child of node.children) {
      convertNodesToGanttTasks(child, result);
    }
  }

  return result;
}

/**
 * 根据ID查找节点
 */
export function findNodeById(node: MindMapNode, id: string): MindMapNode | null {
  if (node.id === id) {
    return node;
  }

  if (node.children && node.children.length > 0) {
    for (const child of node.children) {
      const found = findNodeById(child, id);
      if (found) {
        return found;
      }
    }
  }

  return null;
}

/**
 * 递归更新节点
 */
export function updateNodeRecursive(
  node: MindMapNode,
  nodeId: string,
  updates: Partial<MindMapNode>
): MindMapNode {
  const updatedNode: MindMapNode = { ...node };

  if (node.id === nodeId) {
    return { ...node, ...updates, updatedAt: Date.now() };
  }

  if (updatedNode.children && updatedNode.children.length > 0) {
    updatedNode.children = updatedNode.children.map((child) =>
      updateNodeRecursive(child, nodeId, updates)
    );
  }

  return updatedNode;
}

/**
 * 添加子节点
 */
export function addChildNode(
  node: MindMapNode,
  parentId: string,
  newChild: MindMapNode
): MindMapNode {
  const updatedNode: MindMapNode = { ...node };

  if (node.id === parentId) {
    updatedNode.children = [...(node.children || []), newChild];
    return updatedNode;
  }

  if (updatedNode.children && updatedNode.children.length > 0) {
    updatedNode.children = updatedNode.children.map((child) =>
      addChildNode(child, parentId, newChild)
    );
  }

  return updatedNode;
}

/**
 * 删除节点
 */
export function deleteNode(node: MindMapNode, nodeId: string): MindMapNode {
  const updatedNode: MindMapNode = { ...node };

  if (node.id === nodeId) {
    return node;
  }

  if (updatedNode.children && updatedNode.children.length > 0) {
    updatedNode.children = updatedNode.children
      .filter((child) => child.id !== nodeId)
      .map((child) => deleteNode(child, nodeId));
  }

  return updatedNode;
}

/**
 * 统计节点总数
 */
export function countNodes(node: MindMapNode): number {
  let count = 1;
  if (node.children && node.children.length > 0) {
    for (const child of node.children) {
      count += countNodes(child);
    }
  }
  return count;
}

/**
 * 计算子任务进度汇总
 */
export function calculateChildrenProgress(node: MindMapNode): {
  completed: number;
  total: number;
  progress: number;
} {
  const children = node.children || [];
  let completed = 0;
  let total = 0;

  for (const child of children) {
    if (child.taskInfo) {
      total++;
      if (child.taskInfo.status === 'completed') {
        completed++;
      }
    }
    if (child.children && child.children.length > 0) {
      const childProgress = calculateChildrenProgress(child);
      total += childProgress.total;
      completed += childProgress.completed;
    }
  }

  return {
    completed,
    total,
    progress: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

/**
 * 创建默认任务信息
 */
export function createDefaultTaskInfo(): TaskInfo {
  return {
    type: 'task',
    status: 'defining',
    priority: 'normal',
    progress: 0,
    startDate: undefined,
    endDate: undefined,
    duration: undefined,
    assignee: undefined,
    tags: [],
    completedChildren: 0,
    totalChildren: 0,
  };
}

/**
 * 获取状态对应的颜色
 */
export function getStatusColor(status: TaskStatus): string {
  const colors: Record<TaskStatus, string> = {
    'defining': '#409EFF',
    'pending': '#FAAD14',
    'inProgress': '#13C2C2',
    'completed': '#52C41A',
  };
  return colors[status] || '#409EFF';
}

/**
 * 获取优先级对应的颜色
 */
export function getPriorityColor(priority: 'high' | 'normal' | 'low'): string {
  const colors = {
    high: '#FAAD14',
    normal: '#1890FF',
    low: '#52C41A',
  };
  return colors[priority] || '#1890FF';
}

/**
 * 生成唯一ID
 */
export function generateId(): string {
  return `node_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// ==================== 任务相关常量 ====================

// 任务状态
export const TASK_STATUS = [
  { value: 'defining', label: '定义中', color: '#409EFF' },
  { value: 'pending', label: '已发放', color: '#FAAD14' },
  { value: 'inProgress', label: '已提交', color: '#13C2C2' },
  { value: 'completed', label: '已完成', color: '#52C41A' },
];

// 任务重要度
export const TASK_IMPORTANCE = [
  { value: 'high', label: '高', color: '#FAAD14' },
  { value: 'normal', label: '中', color: '#1890FF' },
  { value: 'low', label: '普通', color: '#52C41A' },
];

// 任务层级
export const TASK_LEVEL = [
  { value: 'L1', label: '一级任务' },
  { value: 'L2', label: '二级任务' },
  { value: 'L3', label: '三级任务' },
  { value: 'L4', label: '四级任务' }
];

// 执行角色
export const TASK_ROLE = [
  { value: 'manager', label: '项目经理' },
  { value: 'developer', label: '开发人员' },
  { value: 'designer', label: '设计师' },
  { value: 'tester', label: '测试人员' },
  { value: 'reviewer', label: '审核人员' }
];

// 任务输入类型
export const TASK_INPUT_TYPE = [
  { value: 'document', label: '文档' },
  { value: 'code', label: '代码' },
  { value: 'image', label: '图片' },
  { value: 'data', label: '数据' }
];

// 任务输出执行方式
export const TASK_OUTPUT_EXEC_MODE = [
  { value: 'manual', label: '手动' },
  { value: 'auto', label: '自动' },
  { value: 'semi-auto', label: '半自动' }
];

// 任务输出文件类型
export const TASK_OUTPUT_FILE_TYPE = [
  { value: 'doc', label: '文档' },
  { value: 'code', label: '代码' },
  { value: 'image', label: '图片' },
  { value: 'data', label: '数据' },
  { value: 'other', label: '其他' }
];
