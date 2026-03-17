/**
 * 思维导图组件
 * 基于 simple-mind-map 库封装
 */

import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from 'react';
import MindMap from 'simple-mind-map';
import type {
  MindMapProps,
  MindMapRef,
  MindMapNode,
  MindMapNodeStyle,
} from '../../types/mindmap';
import { TASK_ROLE } from '../../utils/mindmap';
import './MindMap.css';
import './HoverButton.css';

// 数据格式转换
/**
 * 将 MindMapNode 数据转换为 simple-mind-map 所需的格式
 * 
 * @param node - 我们的 MindMapNode 节点数据
 * @returns simple-mind-map 的节点数据格式
 */
const convertToSimpleMindMapData = (node: MindMapNode): any => {
  const result: any = {
    data: {
      text: node.text,
      expand: !node.collapsed,
    },
    children: [],
  };

  if (node.taskInfo) {
    result.data.taskInfo = node.taskInfo;
  }

  if (node.style) {
    result.data.style = node.style;
  }

  if (node.id) {
    result.data.id = node.id;
  }

  if (node.children && node.children.length > 0) {
    result.children = node.children.map((child: MindMapNode) => convertToSimpleMindMapData(child));
  }

  return result;
};

/**
 * 将 simple-mind-map 的数据格式转换回 MindMapNode
 * 
 * @param data - simple-mind-map 返回的数据
 * @returns 我们的 MindMapNode 节点数据
 */
const convertFromSimpleMindMapData = (data: any): MindMapNode => {
  // 处理 mindMap.getData() 返回的格式 { layout: "...", root: {...}, ... }
  const rootData = data.root || data;

  const result: MindMapNode = {
    id: rootData.data?.id || 'root',
    text: rootData.data?.text || '',
    collapsed: rootData.data?.expand === false,
  };

  if (rootData.data?.taskInfo) {
    result.taskInfo = rootData.data.taskInfo;
  }

  if (rootData.data?.style) {
    result.style = rootData.data.style;
  }

  if (rootData.children && rootData.children.length > 0) {
    result.children = rootData.children.map((child: any, index: number) => ({
      ...convertFromSimpleMindMapData(child),
      id: child.data?.id || `node_${index}`,
    }));
  }

  return result;
};

/**
 * MindMapComponent 核心思维导图组件
 * 封装了 simple-mind-map 库，提供了 React 风格的接口
 * 
 * @param props - 组件属性
 * @param ref - 暴露给父组件的实例方法
 */
const MindMapComponent: React.ForwardRefRenderFunction<MindMapRef, MindMapProps> = (
  {
    data,
    selectedNodeId,
    width = '100%',
    height = '100%',
    readonly = false,
    layout = 'mindMap',
    themeConfig ,
    onNodeClick,
    onNodeSelect,
    onNodeAdd,
    onNodeAddBrother,
    onNodeDelete,
    onDataChange,
    onBackgroundClick,
  },
  ref
) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mindMapInstanceRef = useRef<any>(null);
  const dataRef = useRef<MindMapNode>(data);
  const initializedRef = useRef(false);
  // 标记是否正在更新数据（来自父组件），避免触发 node_active 事件时误判为用户点击背景
  const isUpdatingDataRef = useRef(false);
  const isUnmountedRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  // 使用 ref 存储每个节点的交付物展开状态，避免被重渲染清除
  const deliverablesExpandedRef = useRef<Map<string, boolean>>(new Map());

  // 更新数据引用和数据变化
  useEffect(() => {
    dataRef.current = data;

    // 如果 mindMap 已初始化，且数据确实变化了，则更新 mindMap
    if (mindMapInstanceRef.current && initializedRef.current) {
      try {
        isUpdatingDataRef.current = true; // 标记正在更新数据
        const simpleData = convertToSimpleMindMapData(data);
        mindMapInstanceRef.current.setData(simpleData);
        // 延迟重新渲染以确保节点内容正确更新
        setTimeout(() => {
          if (mindMapInstanceRef.current && !isUnmountedRef.current) {
            mindMapInstanceRef.current.render();
          }
        }, 50);
        // 延迟重置标记，让 node_active 事件先触发完成
        setTimeout(() => {
          isUpdatingDataRef.current = false;
        }, 200);
      } catch (e) {
        console.warn('更新数据失败:', e);
        isUpdatingDataRef.current = false;
      }
    }
  }, [data]);

  // 初始化 MindMap
  useEffect(() => {

    if (initializedRef.current) {
      return;
    }

    let retryCount = 0;
    const maxRetries = 10;

    /**
     * 尝试初始化 MindMap 实例
     * 处理容器未就绪和尺寸异常的情况
     */
    const tryInit = () => {
      if (initializedRef.current) {
        return;
      }

      const container = containerRef.current;
      if (!container) {
        if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(tryInit, 200);
        }
        return;
      }

      // 设置容器尺寸和背景（避免 simple-mind-map 的 bug）
      container.style.width = '100%';
      container.style.height = '100%';
      container.style.background = '#ffffff';

      // 修补 simple-mind-map 的 getComputedStyle bug
      // 当元素被卸载或不是有效 DOM 时，simple-mind-map 可能抛出错误
      const originalGetComputedStyle = window.getComputedStyle;
      window.getComputedStyle = function(el, ...args) {
        if (!el || typeof el !== 'object' || !el.tagName) {
          return originalGetComputedStyle(document.body, ...args);
        }
        return originalGetComputedStyle.call(this, el, ...args);
      };

      const rect = container.getBoundingClientRect();

      // 确保容器有有效尺寸，否则 mindMap 初始化会失败或显示异常
      if (rect.width < 100 || rect.height < 100) {
        if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(tryInit, 200);
        } else {
          setError('容器尺寸无效');
          setLoading(false);
        }
        return;
      }

      try {
        const simpleData = convertToSimpleMindMapData(data);

        // 先创建实例，再设置数据，避免 theme bug
        const mindMap = new MindMap({
          el: container,
          layout: layout,
          theme: 'default',
          themeConfig: themeConfig,
          textEditBtn: !readonly,
          textDraggable: !readonly,
          nodeDraggable: !readonly,
          nodeEditable: !readonly,
          mousewheelZoom: true,
          fit: true, // 启用自动适应，防止渲染时从左上角闪烁
          animation: false,
          isUseCustomNodeContent: true, // 启用自定义节点内容
          /**
           * 自定义节点内容渲染函数
           * 用于在节点中展示任务状态、进度、执行人、交付物等丰富信息
           * 
           * @param node - simple-mind-map 的节点对象
           * @returns HTMLElement - 自定义的 DOM 元素
           */
          customCreateNodeContent: (node: any) => {
            const data = node.nodeData.data;
            const taskInfo = data.taskInfo || {};
            const text = data.text;

            // 获取节点唯一ID，用于存储展开状态
            const nodeId = node.nodeData.id || node.nodeData.data?.id || 'unknown';
            // 从 ref 中读取当前展开状态（如果存在的话）
            const isExpanded = deliverablesExpandedRef.current.get(nodeId) || false;

            // 创建容器
            const div = document.createElement('div');
            div.className = 'node-wrapper';
            div.setAttribute('data-node-id', nodeId); // 添加节点 ID 属性，用于查找节点 DOM
            // div.style.width = '300px'; // 外部容器可以不设宽度，由内部卡片撑开
            
            // 状态映射
            const statusMap: Record<string, { label: string, color: string, bg: string, borderColor: string }> = {
              'defining': { label: '定义中', color: '#409EFF', bg: '#ecf5ff', borderColor: '#d9ecff' },
              'pending': { label: '已发放', color: '#FAAD14', bg: '#fff7e6', borderColor: '#ffd591' },
              'inProgress': { label: '已提交', color: '#13C2C2', bg: '#e6fffb', borderColor: '#87e8de' },
              'completed': { label: '已完成', color: '#52C41A', bg: '#f6ffed', borderColor: '#b7eb8f' },
            };
            const statusConfig = statusMap[taskInfo.status] || statusMap['defining'];
            
            // 进度值
            const progress = taskInfo.progress || 0;
            // 进度圆环颜色
            const progressColor = '#1677ff'; // 蓝色进度条

            // 获取角色中文名称
            const roleLabel = taskInfo.role 
              ? (TASK_ROLE.find(r => r.value === taskInfo.role)?.label || taskInfo.role)
              : '';
            
            // 构建角色+执行人显示文本
            const executorDisplay = roleLabel && taskInfo.executor 
              ? `${roleLabel}：${taskInfo.executor}`
              : (roleLabel || taskInfo.executor || taskInfo.assignee || '');

            // 构建 HTML 结构
            const priorityClass = taskInfo.priority ? `priority-${taskInfo.priority}` : '';
            
            div.innerHTML = `
              <div class="custom-node-card ${priorityClass}">
                
                <!-- 悬浮状态标签 (左上角外部) -->
                <div class="node-status-floating ${taskInfo.status}" style="color: ${statusConfig.color}; background: ${statusConfig.bg}; border-color: ${statusConfig.borderColor};">
                  ${statusConfig.label}
                </div>

                <!-- 顶部：进度圆环 + 负责人 + 复选框 -->
                <div class="node-header">
                  <!-- 左侧：进度圆环 -->
                  <div class="node-progress-ring">
                    <div class="progress-circle" style="background: conic-gradient(${progressColor} ${progress}%, #f0f0f0 ${progress}% 100%);">
                      <div class="progress-inner">
                        <span class="progress-text" style="color: ${progressColor}">${progress}<span class="percent-symbol">%</span></span>
                      </div>
                    </div>
                  </div>

                  <!-- 中间：负责人信息 (居中) -->
                  <div class="node-header-center">
                    ${executorDisplay ? `
                      <div class="node-assignee-header" title="执行人: ${executorDisplay}">
                        <span class="role-icon">👤</span>
                        <span class="role-name">${executorDisplay}</span>
                      </div>
                    ` : ''}
                  </div>

                  <!-- 右侧：复选框 -->
                  <div class="node-checkbox-wrapper">
                    <input type="checkbox" class="node-checkbox" ${taskInfo.checked ? 'checked' : ''} />
                  </div>
                </div>

                <!-- 中间内容堆叠区 (二层结构) -->
                <div class="node-content-stack">
                  
                  <!-- 1. 任务名称 -->
                  <div class="node-block-title" title="${text}">
                    ${text}
                  </div>

                  <!-- 2. 时间 + 天数 -->
                  ${(taskInfo.startDate && taskInfo.endDate) ? `
                    <div class="node-block-time">
                      <div class="time-left">
                        <span class="time-icon">📅</span>
                        <span class="time-range">${taskInfo.startDate} ~ ${taskInfo.endDate}</span>
                      </div>
                      ${taskInfo.duration ? `<span class="duration-badge">(${taskInfo.duration}天)</span>` : ''}
                    </div>
                  ` : ''}
                  
                </div>

                <!-- 底部：交付物 (可折叠) -->
                ${(taskInfo.deliverables && taskInfo.deliverables.length > 0) ? `
                  <div class="node-deliverables-section">
                    <!-- 触发器 -->
                    <div class="deliverables-toggle">
                      <div class="toggle-left">
                        <span class="toggle-icon">📎</span>
                        <span class="toggle-text">交付物 (${taskInfo.deliverables.length})</span>
                      </div>
                      <span class="arrow-icon ${isExpanded ? 'expanded' : 'folded'}">▼</span>
                    </div>
                    
                    <!-- 列表内容 -->
                    <div class="deliverables-list" style="display: ${isExpanded ? 'flex' : 'none'};">
                      ${taskInfo.deliverables.map((file: string) => `
                        <span class="deliverable-tag" title="${file}">
                          📄 ${file}
                        </span>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>
            `;

            // 绑定复选框点击事件
            const checkbox = div.querySelector('.node-checkbox');
            if (checkbox) {
              checkbox.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止冒泡

                // 获取当前节点的 ID
                const nodeId = node.nodeData.id || node.nodeData.data?.id;

                // 使用 setTimeout 延迟执行，确保在复选框默认行为之后获取状态
                setTimeout(() => {
                  const newChecked = checkbox.checked;

                  // 更新节点数据中的 checked 状态
                  node.nodeData.data.taskInfo = {
                    ...taskInfo,
                    checked: newChecked
                  };

                  // 通过 mindMap 获取所有节点数据，查找并更新子节点 DOM
                  const rootData = mindMap.getData();

                  // 递归查找并更新子节点数据和 DOM
                  const updateChildrenCheckboxDOM = (data: any, targetId: string, checked: boolean): boolean => {
                    if (!data) return false;

                    const currentId = data.data?.id;
                    if (currentId === targetId) {
                      // 找到了目标节点，更新所有子节点的数据和 DOM
                      if (data.children && data.children.length > 0) {
                        const updateChildrenDOM = (children: any[]) => {
                          children.forEach((child: any) => {
                            // 更新子节点数据
                            if (child.data && child.data.taskInfo) {
                              child.data.taskInfo = {
                                ...child.data.taskInfo,
                                checked: checked
                              };
                            }
                            // 更新子节点 DOM
                            if (child.data?.id) {
                              const nodeEl = document.querySelector(`[data-node-id="${child.data.id}"]`);
                              if (nodeEl) {
                                const childCheckbox = nodeEl.querySelector('.node-checkbox');
                                if (childCheckbox) {
                                  childCheckbox.checked = checked;
                                }
                              }
                            }
                            // 递归更新子节点的子节点
                            if (child.children && child.children.length > 0) {
                              updateChildrenDOM(child.children);
                            }
                          });
                        };
                        updateChildrenDOM(data.children);
                      }
                      return true;
                    }

                    if (data.children && data.children.length > 0) {
                      for (const child of data.children) {
                        if (updateChildrenCheckboxDOM(child, targetId, checked)) {
                          return true;
                        }
                      }
                    }
                    return false;
                  };

                  // 更新所有子节点 DOM
                  updateChildrenCheckboxDOM(rootData, nodeId, newChecked);

                  // 双向联动：更新父节点的 DOM 状态
                  const updateParentCheckboxDOM = (data: any, targetId: string): boolean => {
                    if (!data) return false;

                    const currentId = data.data?.id;
                    if (currentId === targetId) {
                      return true;
                    }

                    if (data.children && data.children.length > 0) {
                      for (const child of data.children) {
                        if (updateParentCheckboxDOM(child, targetId)) {
                          // 找到了目标节点，更新当前节点（父节点）的 DOM
                          if (data.data?.id) {
                            const parentEl = document.querySelector(`[data-node-id="${data.data.id}"]`);
                            if (parentEl) {
                              const parentCheckbox = parentEl.querySelector('.node-checkbox');
                              if (parentCheckbox) {
                                // 检查所有子节点的勾选状态
                                let allChecked = true;
                                if (data.children) {
                                  data.children.forEach((sibling: any) => {
                                    if (!sibling.data?.taskInfo?.checked) {
                                      allChecked = false;
                                    }
                                  });
                                }
                                parentCheckbox.checked = allChecked;
                              }
                            }
                          }
                          return true;
                        }
                      }
                    }
                    return false;
                  };

                  updateParentCheckboxDOM(rootData, nodeId);
                }, 0);
              });
            }

            // 绑定状态标签点击事件
            const statusTag = div.querySelector('.node-status-floating');
            if (statusTag) {
              statusTag.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止冒泡
              });
            }

            // 绑定右键菜单事件
            div.addEventListener('contextmenu', (e) => {
              e.preventDefault();
              e.stopPropagation();

              const nodeId = node.nodeData.id || node.nodeData.data?.id;
              const isRoot = nodeId === 'root';

              // 创建右键菜单
              const existingMenu = document.querySelector('.node-context-menu');
              if (existingMenu) {
                existingMenu.remove();
              }

              const menu = document.createElement('div');
              menu.className = 'node-context-menu';

              // 根据是否为根节点构建菜单项
              let menuHtml = '';
              if (!isRoot) {
                menuHtml += '<div class="menu-item" data-action="add-brother">插入同级节点</div>';
              }
              menuHtml += '<div class="menu-item" data-action="add-child">插入子节点</div>';
              if (!isRoot) {
                menuHtml += '<div class="menu-item menu-item-danger" data-action="delete">删除节点</div>';
              }
              menu.innerHTML = menuHtml;

              menu.style.cssText = `
                position: fixed;
                left: ${e.clientX}px;
                top: ${e.clientY}px;
                background: #fff;
                border: 1px solid #d9d9d9;
                border-radius: 6px;
                box-shadow: 0 2px 8px rgba(0,0,0,0.15);
                z-index: 1000;
                padding: 4px 0;
                min-width: 120px;
              `;

              // 菜单项样式
              const menuItems = menu.querySelectorAll('.menu-item');
              menuItems.forEach((item: any) => {
                const action = item.getAttribute('data-action');
                const isDelete = action === 'delete';
                const isAddBrother = action === 'add-brother';
                // 根节点禁用同级和删除
                const isDisabled = isRoot && (isDelete || isAddBrother);

                item.style.cssText = `
                  padding: 8px 16px;
                  cursor: ${isDisabled ? 'not-allowed' : 'pointer'};
                  font-size: 13px;
                  ${isDelete ? 'color: #ff4d4f;' : ''}
                  ${isDisabled ? 'color: #ccc;' : ''}
                `;

                if (isDisabled) {
                  return; // 不绑定点击事件
                }

                item.addEventListener('mouseenter', () => {
                  item.style.background = isDelete ? '#fff1f0' : '#f5f5f5';
                });
                item.addEventListener('mouseleave', () => {
                  item.style.background = '#fff';
                });
                item.addEventListener('click', (evt) => {
                  evt.stopPropagation();
                  if (action === 'add-brother' && onNodeAddBrother) {
                    // 通知父组件打开创建同级节点弹窗
                    onNodeAddBrother(nodeId, { text: '', nodeType: 'task' });
                  } else if (action === 'add-child' && onNodeAdd) {
                    // 通知父组件打开创建子节点弹窗
                    onNodeAdd(nodeId, { text: '', nodeType: 'task' });
                  } else if (action === 'delete' && onNodeDelete) {
                    // 通知父组件删除节点
                    onNodeDelete(nodeId);
                  }
                  menu.remove();
                });
              });

              document.body.appendChild(menu);

              // 点击其他地方关闭菜单
              const closeMenu = (evt: MouseEvent) => {
                if (!menu.contains(evt.target as Node)) {
                  menu.remove();
                  document.removeEventListener('click', closeMenu);
                }
              };
              setTimeout(() => {
                document.addEventListener('click', closeMenu);
              }, 0);
            });

            // 绑定交付物折叠点击事件
            const toggleBtn = div.querySelector('.deliverables-toggle');
            const deliverablesList = div.querySelector('.deliverables-list');
            const arrowIcon = div.querySelector('.arrow-icon');
            if (toggleBtn) {
              // 使用 node 的唯一 ID 作为 key，存储展开状态
              const nodeId = node.nodeData.id || node.nodeData.data?.id || 'unknown';
              // 保存 node 引用，用于后续更新节点大小
              const nodeRef = node;

              const handleToggle = (e: any) => {
                e.stopPropagation(); // 阻止冒泡
                e.stopImmediatePropagation(); // 阻止其他监听器
                e.preventDefault(); // 防止默认行为

                // 从 ref Map 读取当前状态
                const currentExpanded = deliverablesExpandedRef.current.get(nodeId) || false;
                const newExpanded = !currentExpanded;

                // 保存到 ref Map（这样即使节点重新渲染也能恢复状态）
                deliverablesExpandedRef.current.set(nodeId, newExpanded);

                // 直接操作 DOM 元素切换显示状态
                if (deliverablesList) {
                  deliverablesList.style.display = newExpanded ? 'flex' : 'none';
                }
                if (arrowIcon) {
                  arrowIcon.classList.remove('folded', 'expanded');
                  arrowIcon.classList.add(newExpanded ? 'expanded' : 'folded');
                }

                // 延迟重新计算节点大小，确保 DOM 更新完成
                setTimeout(() => {
                  try {
                    nodeRef.getSize();
                    nodeRef.layout();
                    mindMap.render();
                  } catch (err) {
                    console.warn('更新节点大小失败:', err);
                  }
                }, 50);

              };

              // 只绑定 click 事件
              toggleBtn.addEventListener('click', handleToggle);
            }

            return div;
          }
        });
        if (simpleData) {
          mindMap.setData(simpleData);
          // 延迟调用 fit() 确保视图渲染完成后再适应
          setTimeout(() => {
            try {
              mindMap.view.fit();
              // fit 完成后设置 initialized，让遮罩层淡出
              setInitialized(true);
            } catch (e) {
              console.warn('fit error:', e);
              setInitialized(true);
            }
          }, 100);
        } else {
          setInitialized(true);
        }

        mindMapInstanceRef.current = mindMap;
        initializedRef.current = true;
        setLoading(false);
        // setInitialized 会在 setTimeout 的 fit() 完成后设置

        // 监听节点点击 - 尝试多个事件名称
        const handleNodeClick = (e: any) => {

          // 检查是否点击的是自定义内容区域（如交付物展开按钮）
          if (e.target && e.target.closest && e.target.closest('.deliverables-toggle')) {
            return;
          }

          // simple-mind-map 的 nodeClick 事件，节点数据在 e.nodeData 中
          // 或者可能在 e.data 中（取决于版本）
          let nodeData = e.nodeData || e.data || e;

          // 如果 nodeData 有 nodeData 属性（双重嵌套），取内层的
          if (nodeData.nodeData) {
            nodeData = nodeData.nodeData;
          }

          const node = convertFromSimpleMindMapData(nodeData);
          if (onNodeClick) {
            onNodeClick(node);
          }
          if (onNodeSelect) {
            onNodeSelect(node.id);
          }
        };

        // 尝试多个可能的事件名称
        mindMap.on('nodeClick', handleNodeClick);
        mindMap.on('node_click', handleNodeClick);
        mindMap.on('click', handleNodeClick);


        mindMap.on('node_active', (node: any) => {
          // 只有当用户真正点击画布背景时才触发 onBackgroundClick
          // 排除数据变化导致的自动选中/取消选中
          if (!node && onBackgroundClick && !isUpdatingDataRef.current) {
             onBackgroundClick();
          }
        });

        // 监听数据变化
        mindMap.on('dataChange', (e: any) => {
          if (isUnmountedRef.current) return;
          const convertedData = convertFromSimpleMindMapData(e.data);
          if (onDataChange) {
            // 比较数据是否真的变化了，避免不必要的更新导致节点重新渲染
            const oldData = dataRef.current;
            const isDataEqual = JSON.stringify(oldData) === JSON.stringify(convertedData);
            if (!isDataEqual) {
              onDataChange(convertedData);
            }
          }
        });

        // 监听节点展开/折叠
        mindMap.on('nodeCollapsed', () => {
          if (isUnmountedRef.current || !onDataChange) return;
          try {
            const currentData = mindMap.getData(true);
            const convertedData = convertFromSimpleMindMapData(currentData);
            const oldData = dataRef.current;
            if (JSON.stringify(oldData) !== JSON.stringify(convertedData)) {
              onDataChange(convertedData);
            }
          } catch (err) {
            console.warn('getData error:', err);
          }
        });

        mindMap.on('nodeExpanded', () => {
          if (isUnmountedRef.current || !onDataChange) return;
          try {
            const currentData = mindMap.getData(true);
            const convertedData = convertFromSimpleMindMapData(currentData);
            const oldData = dataRef.current;
            if (JSON.stringify(oldData) !== JSON.stringify(convertedData)) {
              onDataChange(convertedData);
            }
          } catch (err) {
            console.warn('getData error:', err);
          }
        });

      } catch (err) {
        console.error('MindMap 初始化失败:', err);
        setError(String(err));
        setLoading(false);
      }
    };

    // 延迟启动初始化
    const timer = setTimeout(() => {
      tryInit();
    }, 100);

    return () => {
      clearTimeout(timer);
      isUnmountedRef.current = true;
      if (mindMapInstanceRef.current) {
        try {
          mindMapInstanceRef.current.destroy();
        } catch (e) {
          // 忽略销毁错误
        }
        mindMapInstanceRef.current = null;
      }
      initializedRef.current = false;
    };
  }, []);

  // 处理布局切换
  useEffect(() => {
    if (mindMapInstanceRef.current && initializedRef.current) {
      try {
        mindMapInstanceRef.current.setLayout(layout);
        // 重新渲染并适应视图，防止闪烁
        mindMapInstanceRef.current.render();
        try {
          mindMapInstanceRef.current.view.fit();
        } catch (e) {
          console.warn('fit error:', e);
        }
      } catch (e) {
        console.warn('setLayout error:', e);
      }
    } else {
    }
  }, [layout]);

  // 暴露方法给父组件
  useImperativeHandle(ref, () => ({
    /**
     * 获取当前导图数据
     * @returns 转换后的 MindMapNode 数据
     */
    getData: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          const simpleData = mindMapInstanceRef.current.getData();
          return convertFromSimpleMindMapData(simpleData);
        } catch (e) {
          return dataRef.current;
        }
      }
      return dataRef.current;
    },
    /**
     * 设置导图数据
     * @param newData - 新的 MindMapNode 数据
     */
    setData: (newData: MindMapNode) => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          const simpleData = convertToSimpleMindMapData(newData);
          mindMapInstanceRef.current.setData(simpleData);
        } catch (e) {
          console.warn('setData error:', e);
        }
      }
      dataRef.current = newData;
    },
    /**
     * 获取当前选中的节点
     * @returns 选中的 MindMapNode 或 null
     */
    getSelectedNode: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          const selectedNode = mindMapInstanceRef.current.getSelectedNode();
          if (selectedNode) {
            return convertFromSimpleMindMapData(selectedNode);
          }
        } catch (e) {
          return null;
        }
      }
      return null;
    },
    /**
     * 选中指定 ID 的节点
     * @param nodeId - 节点 ID
     */
    selectNode: (nodeId: string) => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          mindMapInstanceRef.current.selectNodeById(nodeId);
        } catch (e) {
          console.warn('selectNodeById error:', e);
        }
      }
    },
    /**
     * 展开所有节点
     */
    expandAll: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          mindMapInstanceRef.current.expandAll();
        } catch (e) {
          console.warn('expandAll error:', e);
        }
      }
    },
    /**
     * 折叠所有节点
     */
    collapseAll: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          mindMapInstanceRef.current.collapseAll();
        } catch (e) {
          console.warn('collapseAll error:', e);
        }
      }
    },
    /**
     * 适应画布视图
     */
    fitView: () => {
      if (mindMapInstanceRef.current && initializedRef.current) {
        try {
          mindMapInstanceRef.current.view.fit();
        } catch (e) {
          console.warn('fit error:', e);
        }
      }
    },
    /**
     * 放大
     */
    zoomIn: () => {
      if (mindMapInstanceRef.current && initializedRef.current) {
        try {
          // 放大 20%
          const transformData = mindMapInstanceRef.current.view.getTransformData();
          const newScale = Math.min(3, (transformData.scaleX || 1) + 0.2);
          mindMapInstanceRef.current.view.setScale(newScale);
        } catch (e) {
          console.warn('zoomIn error:', e);
        }
      }
    },
    /**
     * 缩小
     */
    zoomOut: () => {
      if (mindMapInstanceRef.current && initializedRef.current) {
        try {
          // 缩小 20%
          const transformData = mindMapInstanceRef.current.view.getTransformData();
          const newScale = Math.max(0.2, (transformData.scaleX || 1) - 0.2);
          mindMapInstanceRef.current.view.setScale(newScale);
        } catch (e) {
          console.warn('zoomOut error:', e);
        }
      }
    },
    /**
     * 撤销
     */
    undo: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          mindMapInstanceRef.current.execCommand('UNDO');
        } catch (e) {
          console.warn('undo error:', e);
        }
      }
    },
    /**
     * 重做
     */
    redo: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          mindMapInstanceRef.current.execCommand('REDO');
        } catch (e) {
          console.warn('redo error:', e);
        }
      }
    },
    /**
     * 导出为 PNG 图片
     */
    exportAsPNG: async () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          const blob = await mindMapInstanceRef.current.exportPng();
          return blob;
        } catch (e) {
          throw new Error('Export failed');
        }
      }
      throw new Error('MindMap not initialized');
    },
    /**
     * 导出为 JSON 数据
     */
    exportAsJSON: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          const simpleData = mindMapInstanceRef.current.getData();
          return convertFromSimpleMindMapData(simpleData);
        } catch (e) {
          return dataRef.current;
        }
      }
      return dataRef.current;
    },
    /**
     * 添加同级节点
     */
    addBrotherNode: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          mindMapInstanceRef.current.execCommand('INSERT_SIBLING_NODE');
        } catch (e) {
          console.warn('addBrotherNode error:', e);
        }
      }
    },
    /**
     * 添加子节点
     */
    addChildNode: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          mindMapInstanceRef.current.execCommand('INSERT_CHILD_NODE');
        } catch (e) {
          console.warn('addChildNode error:', e);
        }
      }
    },
    /**
     * 删除当前选中节点
     */
    deleteNode: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          mindMapInstanceRef.current.execCommand('REMOVE_NODE');
        } catch (e) {
          console.warn('deleteNode error:', e);
        }
      }
    },
    /**
     * 获取当前选中节点样式
     */
    getNodeStyle: () => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          const selectedNode = mindMapInstanceRef.current.getSelectedNode();
          if (selectedNode && selectedNode.data) {
            return {
              backgroundColor: selectedNode.data.fillColor,
              borderColor: selectedNode.data.strokeColor,
              fontSize: selectedNode.data.fontSize,
              fontWeight: selectedNode.data.fontWeight,
              color: selectedNode.data.color,
            };
          }
        } catch (e) {
          console.warn('getNodeStyle error:', e);
        }
      }
      return null;
    },
    /**
     * 设置当前选中节点样式
     * @param style - 样式对象
     */
    setNodeStyle: (style: Partial<MindMapNodeStyle>) => {
      if (mindMapInstanceRef.current && !isUnmountedRef.current) {
        try {
          const styleObj: Record<string, any> = {};

          if (style.backgroundColor !== undefined) {
            styleObj.fillColor = style.backgroundColor;
          }
          if (style.borderColor !== undefined) {
            styleObj.strokeColor = style.borderColor;
          }
          if (style.fontSize !== undefined) {
            styleObj.fontSize = style.fontSize;
          }
          if (style.fontWeight !== undefined) {
            styleObj.fontWeight = style.fontWeight;
          }
          if (style.color !== undefined) {
            styleObj.color = style.color;
          }

          if (Object.keys(styleObj).length > 0) {
            mindMapInstanceRef.current.execCommand('SET_NODE_STYLE', styleObj);
          }
        } catch (e) {
          console.warn('setNodeStyle error:', e);
        }
      }
    },
  }));

  return (
    <div
      ref={containerRef}
      className={`mind-map-canvas ${initialized ? 'initialized' : ''}`}
      style={{ width, height }}
    >
      {/* 加载遮罩层 - 始终渲染，通过CSS控制显示/隐藏 */}
      <div className="loading-overlay">
        <span style={{ color: '#999' }}>加载中...</span>
      </div>
      {error && <div style={{ color: 'red', padding: 20 }}>错误: {error}</div>}
    </div>
  );
};

const MindMapWrapper = forwardRef(MindMapComponent);

MindMapWrapper.displayName = 'MindMap';

export default MindMapWrapper;
