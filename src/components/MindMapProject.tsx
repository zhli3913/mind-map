/**
 * 思维导图项目管理组件
 * 参考 XMind UI 布局
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Button, Tooltip, Tree, message } from 'antd';
import {
  AppstoreOutlined,
  TableOutlined,
  ExpandOutlined,
  FlagOutlined,
  DeleteOutlined,
  SortAscendingOutlined,
  SortDescendingOutlined,
  CheckSquareOutlined,
  ExclamationCircleOutlined,
  EditOutlined,
  CloseOutlined,
  ExportOutlined,
  ImportOutlined,
  FilterOutlined,
  NodeIndexOutlined,
  PartitionOutlined,
  UnorderedListOutlined,
  SaveOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import MindMap from './mindmap/MindMap';
import TaskPanel from './panels/TaskPanel';
import TaskInputPanel from './panels/TaskInputPanel';
import TaskOutputPanel from './panels/TaskOutputPanel';
import StructurePanel from './panels/StructurePanel';
import CreateNodeModal from './modals/CreateNodeModal';
import DeleteNodeModal from './modals/DeleteNodeModal';
import GanttChart from './gantt/GanttChart';
import type { MindMapRef, MindMapNode, TaskInfo, GanttTask, MindMapLayout, MindMapNodeStyle, TaskPriority } from '../types/mindmap';
import { TaskPriorityColors } from '../types/mindmap';
import { convertNodesToGanttTasks, calculateDuration, calculateProgressFromChildren } from '../utils/mindmap';
import './MindMapProject.css';


// 视图类型
type ViewType = 'mindmap' | 'gantt';

interface MindMapProjectProps {
  /** 初始思维导图数据 */
  data: MindMapNode;
  /** 数据变更回调 */
  onDataChange?: (data: MindMapNode) => void;
  /** 容器宽度 */
  width?: string | number;
  /** 容器高度 */
  height?: string | number;
}

/**
 * MindMapProject 思维导图项目管理组件
 * 
 * 集成了思维导图编辑、甘特图展示、任务管理等功能。
 * 采用类似 XMind 的界面布局，左侧/顶部为工具栏，右侧为属性面板。
 */
const MindMapProject: React.FC<MindMapProjectProps> = ({
  data,
  onDataChange,
  width = '100%',
  height = '100%',
}) => {
  const mindMapRef = useRef<MindMapRef>(null);

  // 使用 ref 存储最新数据，避免被 useEffect 重置
  const dataRef = useRef<MindMapNode>(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // 内部数据缓存（用于轻量级更新，不触发 onDataChange）
  // 当需要频繁更新（如拖拽）但不希望立即触发父组件重渲染时使用
  const [internalData, setInternalData] = useState<MindMapNode | null>(null);

  // 优先使用内部数据，否则使用 props 传入的数据
  const currentData = internalData || data;

  // 同步外部数据到内部缓存（当外部数据变化时，重置内部缓存，确保数据一致性）
  useEffect(() => {
    setInternalData(null);
  }, [data]);

  // 视图状态
  const [activeView, setActiveView] = useState<ViewType>('mindmap');
  const [currentLayout, setCurrentLayout] = useState<MindMapLayout>('mindMap');
  const [currentThemeConfig, setCurrentThemeConfig] = useState<any>( {
    showLineMarker: true,
    lineMarkerDir: 'end',
  });
  const [zoom, setZoom] = useState(100);

  // 面板状态 (移除左侧面板相关状态)
  
  // 右侧面板状态
  // rightPanelVisible 控制内容面板是否显示，rightSidebarVisible 始终为 true (或由 css 控制)
  const [rightMenuVisible, setRightMenuVisible] = useState(false);
  const [rightContentVisible, setRightContentVisible] = useState(false);

  // 右侧面板选项卡
  const [rightPanelTab, setRightPanelTab] = useState<string>('style');

  // 选中节点
  const [selectedNode, setSelectedNode] = useState<MindMapNode | null>(null);

  // 创建节点弹窗状态
  const [createNodeModalVisible, setCreateNodeModalVisible] = useState(false);
  const [createNodeType, setCreateNodeType] = useState<'brother' | 'child'>('child');

  // 删除节点弹窗状态
  const [deleteNodeModalVisible, setDeleteNodeModalVisible] = useState(false);

  // 任务面板编辑状态
  const [isTaskEditing, setIsTaskEditing] = useState(false);

  // 切换任务面板编辑状态
  const handleToggleTaskEdit = useCallback(() => {
    // 如果当前是编辑模式，触发保存（通过设置一个标记让 TaskPanel 保存）
    if (isTaskEditing) {
      // 通过改变 selectedNode 来触发 TaskPanel 的保存逻辑
      // 由于 TaskPanel 的 handleSave 是在组件内部定义的，我们需要另一种方式
      // 这里我们直接切换状态，让用户手动保存
    }
    setIsTaskEditing(prev => !prev);
  }, [isTaskEditing]);

  // 任务输入/输出面板的添加方法引用
  const inputPanelRef = useRef<{ openModal?: () => void }>({});
  const outputPanelRef = useRef<{ openModal?: () => void }>({});

  // 转换为甘特图数据
  const ganttTasks: GanttTask[] = convertNodesToGanttTasks(data);

  // 检查甘特图数据是否有效
  const checkGanttDataValid = useCallback((): { valid: boolean; message: string } => {
    const tasksWithDates = ganttTasks.filter(
      (task) => task.start_date && task.end_date
    );

    if (tasksWithDates.length === 0) {
      return {
        valid: false,
        message: '没有符合条件的任务。请为任务设置开始日期和结束日期后切换到甘特图视图。',
      };
    }

    const invalidTasks = tasksWithDates.filter((task) => {
      const start = new Date(task.start_date);
      const end = new Date(task.end_date);
      return start > end;
    });

    if (invalidTasks.length > 0) {
      return {
        valid: false,
        message: `有 ${invalidTasks.length} 个任务的结束日期早于开始日期，请修正后再切换。`,
      };
    }

    return {
      valid: true,
      message: '',
    };
  }, [ganttTasks]);

  // 处理视图切换
  const handleViewChange = (view: ViewType) => {
    if (view === 'gantt') {
      const checkResult = checkGanttDataValid();
      if (!checkResult.valid) {
        message.warning({
          content: checkResult.message,
          icon: <ExclamationCircleOutlined />,
          duration: 5,
        });
        return;
      }
    }
    setActiveView(view);
  };

  // 转换为树形数据用于大纲面板
  const convertToTreeData = (nodes: MindMapNode[]): any[] => {
    return nodes.map((node) => {
      // 根据任务重要度获取图标颜色
      let icon = undefined;
      if (node.taskInfo) {
        const priority = node.taskInfo.priority;
        const color = TaskPriorityColors[priority as TaskPriority] || '#999';
        icon = <FlagOutlined style={{ color }} />;
      }
      return {
        key: node.id,
        title: node.text,
        icon,
        children: node.children ? convertToTreeData(node.children) : undefined,
        isLeaf: !node.children || node.children.length === 0,
      };
    });
  };

  // 处理节点点击
  const handleNodeClick = useCallback((node: MindMapNode) => {
    setSelectedNode(node);
    if(rightMenuVisible){
      setRightMenuVisible(true);
    }
  }, []);

  // 处理大纲树节点点击
  const handleTreeSelect = useCallback((selectedKeys: React.Key[]) => {
    if (selectedKeys.length > 0) {
      const findNode = (nodes: MindMapNode[]): MindMapNode | null => {
        for (const node of nodes) {
          if (node.id === selectedKeys[0]) return node;
          if (node.children) {
            const found = findNode(node.children);
            if (found) return found;
          }
        }
        return null;
      };
      const node = findNode([currentData]);
      if (node) {
        setSelectedNode(node);
        mindMapRef.current?.selectNode(node.id);
      }
    }
  }, [currentData]);

  // 辅助函数：根据 ID 查找节点
  const findNodeById = (nodes: MindMapNode[], targetId: string): MindMapNode | null => {
    for (const node of nodes) {
      if (node.id === targetId) return node;
      if (node.children) {
        const found = findNodeById(node.children, targetId);
        if (found) return found;
      }
    }
    return null;
  };

  // 处理数据变化
  const handleDataChange = useCallback((newData: MindMapNode) => {
    onDataChange?.(newData);
  }, [onDataChange]);

  /**
   * 处理创建新节点
   * 支持添加子节点和同级节点
   * 新节点默认为任务类型，状态为 'defining'
   * 
   * @param newNode - 新节点的初始属性
   */
  const handleCreateNode = useCallback((newNode: Partial<MindMapNode>) => {
    if (!selectedNode) return;

    // 生成唯一 ID
    const newId = `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // 构建新节点 - 直接就是任务节点
    const nodeToAdd: MindMapNode = {
      id: newId,
      text: newNode.text || '新节点',
      nodeType: 'task',
      taskInfo: {
        type: 'task',
        status: 'defining',
        priority: 'normal',
        progress: 0,
      },
      children: newNode.children || []
    };

    // 添加子节点到目标节点
    const addChildNode = (nodes: MindMapNode[], targetId: string): MindMapNode[] => {
      return nodes.map(node => {
        if (node.id === targetId) {
          // 找到目标节点，添加子节点
          return {
            ...node,
            children: [...(node.children || []), nodeToAdd]
          };
        }
        if (node.children) {
          return {
            ...node,
            children: addChildNode(node.children, targetId)
          };
        }
        return node;
      });
    };

    // 递归查找并在目标节点后面插入同级节点
    const addBrotherNodeRecursive = (node: MindMapNode, targetId: string): MindMapNode => {
      // 检查当前节点就是要插入的位置
      if (node.id === targetId) {
        // 这种情况不应该发生，因为根节点不能有同级节点
        return node;
      }

      // 检查子节点中是否有目标节点
      if (node.children) {
        const newChildren: MindMapNode[] = [];
        for (const child of node.children) {
          if (child.id === targetId) {
            // 找到目标节点，在其后面插入新节点
            newChildren.push(child);
            newChildren.push(nodeToAdd);
          } else {
            // 递归处理子节点
            newChildren.push(addBrotherNodeRecursive(child, targetId));
          }
        }
        return { ...node, children: newChildren };
      }

      return node;
    };

    let newData: MindMapNode;
    if (createNodeType === 'brother') {
      // 添加同级节点 - 需要在根节点的直接子节点中查找并插入
      const rootChildren = data.children || [];
      const newChildren: MindMapNode[] = [];
      for (const child of rootChildren) {
        if (child.id === selectedNode.id) {
          newChildren.push(child);
          newChildren.push(nodeToAdd);
        } else {
          newChildren.push(addBrotherNodeRecursive(child, selectedNode.id));
        }
      }
      newData = { ...currentData, children: newChildren };
    } else {
      // 添加子节点
      newData = addChildNode([currentData], selectedNode.id)[0];
    }

    // 更新数据
    onDataChange?.(newData);

    // 同时更新内部数据缓存和 ref，确保右键菜单回调能查到新节点
    setInternalData(newData);
    dataRef.current = newData;

    // 关闭弹窗
    setCreateNodeModalVisible(false);

    // 选中新添加的节点
    setTimeout(() => {
      setSelectedNode(nodeToAdd);
      mindMapRef.current?.selectNode(newId);
    }, 100);

    message.success(createNodeType === 'brother' ? '已添加同级节点' : '已添加子节点');
  }, [selectedNode, createNodeType, data, onDataChange, setCreateNodeModalVisible]);

  /**
   * 处理删除当前选中节点
   * 根节点不可删除
   */
  const handleDeleteNode = useCallback(() => {
    if (!selectedNode) return;

    // 检查是否是根节点
    if (selectedNode.id === 'root') {
      message.error('不能删除根节点');
      return;
    }

    // 从数据中删除节点
    const deleteNodeFromTree = (nodes: MindMapNode[], targetId: string): MindMapNode[] => {
      return nodes
        .filter(node => node.id !== targetId)
        .map(node => {
          if (node.children) {
            return {
              ...node,
              children: deleteNodeFromTree(node.children, targetId)
            };
          }
          return node;
        });
    };

    const newData = deleteNodeFromTree([currentData], selectedNode.id)[0];

    // 更新数据
    onDataChange?.(newData);

    // 关闭弹窗
    setDeleteNodeModalVisible(false);

    // 清除选中状态
    setSelectedNode(null);

    message.success('节点已删除');
  }, [selectedNode, data, onDataChange]);

  /**
   * 处理任务信息的变更
   * 包含自动计算工期和向上汇总进度的逻辑
   * 
   * @param nodeId - 目标节点 ID
   * @param taskInfo - 更新后的任务信息
   * @param syncToParent - 是否同步到父组件（触发重渲染）。默认 true。
   *                       如果在频繁输入（如Input onChange）时设为 false，只更新内部缓存。
   */
  const handleTaskInfoChange = useCallback((nodeId: string, taskInfo: TaskInfo, syncToParent: boolean = true) => {

    // 递归更新节点，包括工期计算和进度向上汇总
    const updateNode = (node: MindMapNode): MindMapNode => {
      // 1. 如果是目标节点，应用更新并计算工期
      if (node.id === nodeId) {
        const newTaskInfo = { ...taskInfo };

        // 自动计算工期
        if (newTaskInfo.startDate && newTaskInfo.endDate) {
          const duration = calculateDuration(newTaskInfo.startDate, newTaskInfo.endDate);
          if (duration !== undefined) {
            newTaskInfo.duration = duration;
          }
        }
        // 如果有子节点，自动计算进度
        if (node.children && node.children.length > 0 && newTaskInfo) {
          const newProgress = calculateProgressFromChildren(node);
          newTaskInfo.progress = newProgress;
        }
        return { ...node, taskInfo: newTaskInfo };
      }

      // 2. 如果有子节点，递归更新并重新计算进度
      if (node.children && node.children.length > 0) {
        const newChildren = node.children.map(child => updateNode(child));

        const newNode = { ...node, children: newChildren };

        // 只有当该节点本身有 taskInfo 时才计算进度（即它是一个任务节点）
        if (newNode.taskInfo) {
          const newProgress = calculateProgressFromChildren(newNode);
          // 如果进度变化了，更新 taskInfo
          if (newNode.taskInfo.progress !== newProgress) {
             newNode.taskInfo = { ...newNode.taskInfo, progress: newProgress };
          }
        }
        return newNode;
      }

      return node;
    };

    const newData = updateNode(currentData);
    
    // 查找更新后的选中节点，确保面板显示最新的计算值（如工期）
    // 注意：findNodeById 需要数组参数
    // 这里我们需要手动遍历查找，因为 findNodeById 在 useCallback 外部定义可能无法直接在此处保证最新引用（虽然在组件内没问题）
    // 为了安全，我们重新实现一个简单的查找
    const findUpdatedNode = (nodes: MindMapNode[], targetId: string): MindMapNode | null => {
        for (const node of nodes) {
            if (node.id === targetId) return node;
            if (node.children) {
                const found = findUpdatedNode(node.children, targetId);
                if (found) return found;
            }
        }
        return null;
    };

    const updatedSelectedNode = findUpdatedNode([newData], nodeId);

    if (syncToParent) {
      // 同步到父组件，触发画布刷新
      onDataChange?.(newData);
      if (updatedSelectedNode) {
        // 创建完全新的对象引用，包括 taskInfo，确保 TaskPanel 能够检测到变化并刷新
        const newSelectedNode = {
          ...updatedSelectedNode,
          taskInfo: updatedSelectedNode.taskInfo ? { ...updatedSelectedNode.taskInfo } : undefined,
          children: updatedSelectedNode.children ? [...updatedSelectedNode.children] : undefined
        };
        setSelectedNode(newSelectedNode);
      }
    } else {
      // 只更新内部缓存，不触发画布刷新
      setInternalData(newData);
      if (updatedSelectedNode) {
        // 创建完全新的对象引用，包括 taskInfo
        const newSelectedNode = {
          ...updatedSelectedNode,
          taskInfo: updatedSelectedNode.taskInfo ? { ...updatedSelectedNode.taskInfo } : undefined,
          children: updatedSelectedNode.children ? [...updatedSelectedNode.children] : undefined
        };
        setSelectedNode(newSelectedNode);
      }
    }
  }, [currentData, onDataChange]);

  /**
   * 处理节点文本内容的变更
   * 
   * @param nodeId - 节点 ID
   * @param text - 新的文本内容
   */
  const handleNodeTextChange = useCallback((nodeId: string, text: string) => {
    const updateNode = (nodes: MindMapNode): MindMapNode => {
      if (nodes.id === nodeId) {
        return { ...nodes, text };
      }
      if (nodes.children) {
        return {
          ...nodes,
          children: nodes.children.map(updateNode),
        };
      }
      return nodes;
    };

    const newData = updateNode(currentData);
    onDataChange?.(newData);
    // 同时更新选中节点的文本，保持同步
    setSelectedNode((prev) => prev ? { ...prev, text } : null);
  }, [currentData, onDataChange]);

  // 处理节点样式变化
  const handleStyleChange = useCallback((nodeId: string, style: Partial<MindMapNodeStyle>) => {
    // 调用 MindMap 组件的方法来设置节点样式
    mindMapRef.current?.setNodeStyle(style);
  }, []);

  // 处理布局切换
  const handleLayoutChange = (newLayout: MindMapLayout) => {
    setCurrentLayout(newLayout);
  };


  const handleFitView = () => {
    mindMapRef.current?.fitView();
    setZoom(100);
  };


  // 渲染顶部菜单栏
  const renderMenuBar = () => (
    <div className="xmind-menu-bar">
      {/* 视图切换按钮放在右侧 */}
      <div className="view-toggle">
         <Tooltip title="思维导图">
          <Button
            type={activeView === 'mindmap' ? 'primary' : 'text'}
            icon={<AppstoreOutlined />}
            onClick={() => handleViewChange('mindmap')}
            size="small"
            style={{ marginRight: 8 }}
          >
            导图
          </Button>
        </Tooltip>
        <Tooltip title="甘特图">
          <Button
            type={activeView === 'gantt' ? 'primary' : 'text'}
            icon={<TableOutlined />}
            onClick={() => handleViewChange('gantt')}
            size="small"
          >
            甘特图
          </Button>
        </Tooltip>
      </div>
    </div>
  );

  // 辅助组件：垂直工具栏按钮
  const ToolbarButton = ({ 
    icon, 
    label, 
    onClick, 
    disabled = false 
  }: { 
    icon: React.ReactNode, 
    label: string, 
    onClick: () => void,
    disabled?: boolean
  }) => (
    <div className={`toolbar-btn ${disabled ? 'disabled' : ''}`} onClick={!disabled ? onClick : undefined}>
      <div className="btn-icon">{icon}</div>
      <div className="btn-label">{label}</div>
    </div>
  );

  // 渲染思维导图工具栏（左侧）
  const renderMindMapToolbar = () => (
      <div className="toolbar-section mindmap-toolbar">
        {/* 节点操作 */}
        <div className="toolbar-group">
          <ToolbarButton
              icon={<SortAscendingOutlined/>}
              label="同级节点"
              onClick={() => {
                setCreateNodeType('brother');
                setCreateNodeModalVisible(true);
              }}
              disabled={!selectedNode || selectedNode.id === 'root'}
          />
          <ToolbarButton
              icon={<SortDescendingOutlined/>}
              label="子节点"
              onClick={() => {
                setCreateNodeType('child');
                setCreateNodeModalVisible(true);
              }}
              disabled={!selectedNode}
          />
          <ToolbarButton
              icon={<DeleteOutlined/>}
              label="删除节点"
              onClick={() => {
                if (selectedNode && selectedNode.id !== 'root') {
                  setDeleteNodeModalVisible(true);
                }
              }}
              disabled={!selectedNode || selectedNode.id === 'root'}
          />
        
        </div>

        {/* 任务/导入导出 (模拟) */}
        <div className="toolbar-group">
          <ToolbarButton
              icon={<ImportOutlined/>}
              label="任务导入"
              onClick={() => {
              }} // 待实现
              disabled
          />
          <ToolbarButton
              icon={<ExportOutlined/>}
              label="任务导出"
              onClick={() => {
              }} // 待实现
              disabled
          />
        </div>

        {/* 任务管理 (模拟) */}
        <div className="toolbar-group">
          <ToolbarButton
              icon={<CheckSquareOutlined/>}
              label="任务启动"
              onClick={() => {
              }} // 待实现
              disabled
          />
          <ToolbarButton
              icon={<FilterOutlined/>}
              label="任务筛选"
              onClick={() => {
              }} // 待实现
              disabled
          />
          <ToolbarButton
              icon={<NodeIndexOutlined/>}
              label="谱系追踪"
              onClick={() => {
              }} // 待实现
              disabled
          />
        </div>
        <div className="toolbar-group">
          <ToolbarButton
              icon={<ExpandOutlined/>}
              label="适应画布"
              onClick={handleFitView}
          />
        </div>
      </div>
  );

  // 渲染工具栏
  const renderToolbar = () => (
      <div className="xmind-toolbar">
        {activeView === 'mindmap' ? (
            renderMindMapToolbar()
        ) : (
            <div className="toolbar-section gantt-toolbar">
              <span style={{color: '#999', marginLeft: 12}}>甘特图模式下工具栏不可用</span>
            </div>
        )}
      </div>
  );

  // 移除左侧面板渲染函数 renderLeftPanel

  const rightPanelNavItems = [
    // { key: 'style', label: '节点样式', icon: <FormatPainterOutlined /> },
    // { key: 'baseStyle', label: '基础样式', icon: <BlockOutlined /> }, // 占位
    // { key: 'theme', label: '主题', icon: <SkinOutlined /> }, // 占位
    { key: 'structure', label: '结构', icon: <PartitionOutlined /> }, // 占位
    { key: 'outline', label: '大纲', icon: <UnorderedListOutlined /> }, // 大纲移到这里
    { key: 'task', label: '任务信息', icon: <CheckSquareOutlined /> }, 
    { key: 'input', label: '任务输入', icon: <ImportOutlined /> },
    { key: 'output', label: '任务输出', icon: <ExportOutlined /> },
  ];

  // 处理右侧导航点击
  const handleRightNavClick = (key: string) => {
    if (rightContentVisible && rightPanelTab === key) {
      // 如果当前面板已打开且点击的是同一个 Tab，则关闭面板
      setRightContentVisible(false);
    } else {
      // 否则打开面板并切换 Tab
      setRightContentVisible(true);
      setRightPanelTab(key);
    }
  };

  // 渲染右侧属性面板
  const renderRightPanel = () => {
    // 获取当前激活的 Tab 信息
    const activeItem = rightPanelNavItems.find(item => item.key === rightPanelTab) || rightPanelNavItems[0];

    // 判断是否为需要选中节点的标签页
    const needsNode = ['task', 'input', 'output'].includes(rightPanelTab);
    // 需要选中节点，且节点需要有任务信息
    const showNoSelection = needsNode && (!selectedNode || !selectedNode.taskInfo);

    return (
      <div className={`xmind-right-container ${rightContentVisible||rightMenuVisible ? 'panel-open' : ''}`}>
        {/* 内容区域 (可滑出) */}
        <div className={`right-content-panel ${rightContentVisible ? 'visible' : 'hidden'}`}>
           {/* 标题栏 */}
          <div className="content-header">
            <span className="header-title">{activeItem.label}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {/* 编辑/保存按钮 - 仅在任务面板显示 */}
              {rightPanelTab === 'task' && selectedNode?.taskInfo && !isTaskEditing &&(
                <Button
                  type={isTaskEditing ? "primary" : "text"}
                  icon={isTaskEditing ? <SaveOutlined /> : <EditOutlined />}
                  size="small"
                  onClick={handleToggleTaskEdit}
                />
              )}
              {/* 新建按钮 - 仅在任务输入/输出面板显示 */}
              {rightPanelTab === 'input' && selectedNode?.taskInfo && (
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  size="small"
                  onClick={() => inputPanelRef.current.openModal?.()}
                >
                  新建
                </Button>
              )}
              {rightPanelTab === 'output' && selectedNode?.taskInfo && (
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  size="small"
                  onClick={() => outputPanelRef.current.openModal?.()}
                >
                  新建
                </Button>
              )}
              <Button
                type="text"
                icon={<CloseOutlined />}
                size="small"
                className="close-btn"
                onClick={() => setRightContentVisible(false)}
              />
            </div>
          </div>
          
          {/* 内容体 */}
          <div className="content-body customScrollbar">
            {/* 未选中节点时的提示 */}
            {showNoSelection && (
              <div className="no-selection">
                <div style={{ fontSize: 24, marginBottom: 12 }}>🖱️</div>
                请选择一个节点
                <div style={{ fontSize: 12, marginTop: 8, opacity: 0.6 }}>查看或编辑任务信息</div>
              </div>
            )}
            {!showNoSelection && rightPanelTab === 'structure' && (
              <StructurePanel
                currentLayout={currentLayout}
                onLayoutChange={handleLayoutChange}
                width="100%"
              />
            )}
            {rightPanelTab === 'task' && !showNoSelection && (
               <TaskPanel
                node={selectedNode}
                visible={true}
                width="100%"
                isEditing={isTaskEditing}
                onToggleEdit={handleToggleTaskEdit}
                onTaskInfoChange={handleTaskInfoChange}
                onNodeTextChange={handleNodeTextChange}
                onClose={() => setRightContentVisible(false)}
               />
            )}
            {rightPanelTab === 'input' && !showNoSelection && (
               <TaskInputPanel
                node={selectedNode}
                visible={true}
                width="100%"
                onTaskInfoChange={handleTaskInfoChange}
                onClose={() => setRightContentVisible(false)}
                onAdd={inputPanelRef}
               />
            )}
            {rightPanelTab === 'output' && !showNoSelection && (
               <TaskOutputPanel
                node={selectedNode}
                visible={true}
                width="100%"
                onTaskInfoChange={handleTaskInfoChange}
                onClose={() => setRightContentVisible(false)}
                onAdd={outputPanelRef}
               />
            )}
            {rightPanelTab === 'outline' && (
              <Tree
                treeData={convertToTreeData([currentData])}
                defaultExpandAll
                onSelect={handleTreeSelect}
                selectedKeys={selectedNode ? [selectedNode.id] : []}
                showIcon
                blockNode
                style={{ background: 'transparent', fontSize: '13px', color: 'var(--xmind-text-color)' }}
              />
            )}
            {/* 其他 Tab 的占位内容 */}
            {['baseStyle', 'theme', 'setting'].includes(rightPanelTab) && (
              <div style={{ padding: 20, textAlign: 'center', color: '#999' }}>
                {activeItem.label} 功能开发中...
              </div>
            )}
          </div>
        </div>

        {/* 右侧垂直导航栏 (始终显示) */}
        <div className="right-panel-sidebar">
          {rightPanelNavItems.map(item => (
            <div
              key={item.key}
              className={`nav-item ${rightPanelTab === item.key && rightContentVisible ? 'active' : ''}`}
              onClick={() => handleRightNavClick(item.key)}
            >
              <div className="nav-icon">{item.icon}</div>
              <div className="nav-label">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="xmind-container" style={{ width, height }}>
      {/* 菜单栏 */}
      {renderMenuBar()}
      
      {/* 工具栏 */}
      {renderToolbar()}

      {/* 主内容区 */}
      <div className="xmind-main">
        {/* 画布区域 */}
        <div className="xmind-canvas">
          {activeView === 'mindmap' ? (
            <MindMap
              ref={mindMapRef}
              data={currentData}
              selectedNodeId={selectedNode?.id}
              width="100%"
              height="100%"
              layout={currentLayout}
              themeConfig={currentThemeConfig}
              onNodeClick={handleNodeClick}
              onDataChange={handleDataChange}
              onBackgroundClick={() => setSelectedNode(null)}
              onNodeAdd={(parentId, node) => {
                // 1. 优先使用 selectedNode
                let targetNode = selectedNode;
                // 2. 如果没有选中节点，使用 dataRef（最新数据）查找
                if (!targetNode) {
                  targetNode = findNodeById([dataRef.current], parentId);
                }
                // 3. 添加子节点（根节点也允许添加子节点）
                if (targetNode) {
                  setSelectedNode(targetNode);
                  setCreateNodeType('child');
                  setCreateNodeModalVisible(true);
                }
              }}
              onNodeAddBrother={(brotherId, node) => {
                // 1. 优先使用 selectedNode
                let targetNode = selectedNode;
                // 2. 如果没有选中节点，使用 dataRef（最新数据）查找
                if (!targetNode) {
                  targetNode = findNodeById([dataRef.current], brotherId);
                }
                // 3. 根节点不能插入同级节点
                if (targetNode && targetNode.id === 'root') {
                  message.warning('根节点不能插入同级节点');
                  return;
                }
                // 4. 非根节点可以插入同级节点
                if (targetNode) {
                  setSelectedNode(targetNode);
                  setCreateNodeType('brother');
                  setCreateNodeModalVisible(true);
                }
              }}
              onNodeDelete={(nodeId) => {
                // 1. 优先使用 selectedNode
                let targetNode = selectedNode;
                // 2. 如果没有选中节点，从 data 中查找
                if (!targetNode) {
                  targetNode = findNodeById([dataRef.current], nodeId);
                }
                // 3. 根节点不能删除
                if (targetNode && targetNode.id === 'root') {
                  message.warning('根节点不能删除');
                  return;
                }
                // 4. 非根节点可以删除
                if (targetNode) {
                  setSelectedNode(targetNode);
                  setDeleteNodeModalVisible(true);
                }
              }}
          />
          ) : (
            <GanttChart
              tasks={ganttTasks}
              width="100%"
              height="100%"
              viewMode="week"
              taskColors={TaskPriorityColors}
            />
          )}
        </div>

        {/* 右侧属性面板 - 甘特图模式隐藏 */}
        {activeView === 'mindmap' && renderRightPanel()}
      </div>

      {/* 创建节点弹窗 */}
      <CreateNodeModal
        visible={createNodeModalVisible}
        nodeType={createNodeType}
        onOk={handleCreateNode}
        onCancel={() => setCreateNodeModalVisible(false)}
      />

      {/* 删除确认弹窗 */}
      <DeleteNodeModal
        visible={deleteNodeModalVisible}
        nodeText={selectedNode?.text || ''}
        hasChildren={!!(selectedNode?.children && selectedNode.children.length > 0)}
        onOk={handleDeleteNode}
        onCancel={() => setDeleteNodeModalVisible(false)}
      />
    </div>
  );
};

export default MindMapProject;
