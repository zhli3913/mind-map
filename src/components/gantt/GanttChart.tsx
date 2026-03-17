/**
 * 甘特图组件
 * 
 * 基于 dhtmlx-gantt 库封装的 React 组件。
 * 支持任务展示、拖拽更新、依赖关系管理、视图切换等功能。
 * 使用 useImperativeHandle 暴露了操作甘特图实例的方法。
 */

import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { Spin } from 'antd';
import type {
  GanttChartProps,
  GanttChartRef,
  GanttTask,
  GanttViewMode,
} from '../../types/mindmap';
import './GanttChart.css';

/**
 * 甘特图组件实现
 * 
 * @param props - 组件属性
 * @param ref - 暴露给父组件的引用，用于调用甘特图方法
 */
const GanttChartComponent: React.ForwardRefRenderFunction<GanttChartRef, GanttChartProps> = (
  {
    tasks,
    width = '100%',
    height = '100%',
    viewMode = 'week',
    readonly = false,
    showTaskNames = true,
    showProgress = true,
    showDependencies = true,
    showTooltip = true,
    startDate,
    endDate,
    taskColors,
    onTaskClick,
    onTaskDoubleClick,
    onTaskUpdate,
    onTaskProgressChange,
    onTaskDateChange,
    onTaskDependencyAdd,
    onTaskDependencyRemove,
    loading = false,
  },
  ref
) => {
  /** 甘特图容器的 DOM 引用 */
  const containerRef = useRef<HTMLDivElement>(null);
  /** dhtmlx-gantt 实例引用 */
  const ganttInstanceRef = useRef<any>(null);
  /** 
   * 任务数据的引用
   * 使用 ref 存储最新的 tasks，以便在事件回调中访问最新的数据
   */
  const tasksRef = useRef<GanttTask[]>(tasks);

  /**
   * 监听 tasks 变化并更新 ref
   * 确保事件回调（如 onTaskClick）中能获取到最新的任务列表
   */
  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  /**
   * 初始化甘特图
   * 动态加载 dhtmlx-gantt 库及其样式，并进行初始化配置
   */
  useEffect(() => {
    if (!containerRef.current) return;

    const loadGantt = async () => {
      try {
        const gantt = (await import('dhtmlx-gantt')).default;

        // 动态加载 CSS 样式
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdn.dhtmlx.com/gantt/edge/dhtmlxgantt.css';
        document.head.appendChild(link);

        // 初始化甘特图实例到容器
        gantt.init(containerRef.current);

        // 基础配置
        gantt.config.date_format = '%Y-%m-%d';
        gantt.config.readonly = readonly;
        gantt.config.show_task_names = showTaskNames;
        gantt.config.show_progress = showProgress;
        gantt.config.show_links = showDependencies;
        gantt.config.tooltip = showTooltip;
        gantt.config.bar_height = 20;
        gantt.config.row_height = 40;

        // 设置时间范围
        if (startDate) {
          gantt.config.start_date = new Date(startDate);
        }
        if (endDate) {
          gantt.config.end_date = new Date(endDate);
        }

        setViewMode(gantt, viewMode);

        // 配置列定义
        gantt.config.columns = [
          { name: 'text', label: '任务名称', tree: true, width: 200 },
          { name: 'start_date', label: '开始时间', align: 'center' },
          { name: 'duration', label: '天数', align: 'center' },
          {
            name: 'progress',
            label: '进度',
            align: 'center',
            template: (task: any) => `${Math.round(task.progress * 100)}%`,
          },
        ];

        // 绑定事件处理 - 点击任务
        gantt.attachEvent('onTaskClick', (id: string) => {
          const task = tasksRef.current.find((t) => t.id === id);
          if (task && onTaskClick) {
            onTaskClick(id, task);
          }
          return true;
        });

        // 绑定事件处理 - 双击任务
        gantt.attachEvent('onTaskDblClick', (id: string) => {
          const task = tasksRef.current.find((t) => t.id === id);
          if (task && onTaskDoubleClick) {
            onTaskDoubleClick(id, task);
          }
          return true;
        });

        // 绑定事件处理 - 任务拖拽（移动、缩放、调整进度）
        gantt.attachEvent('onTaskDrag', (id: string, mode: string) => {
          const task = gantt.getTask(id);
          const updates: Partial<GanttTask> = {
            start_date: gantt.templates.format_date(task.start_date),
            end_date: gantt.templates.format_date(task.end_date),
            progress: task.progress,
          };

          if (onTaskDateChange && (mode === 'move' || mode === 'resize')) {
            onTaskDateChange(id, updates.start_date || '', updates.end_date || '');
          }
          if (onTaskProgressChange && mode === 'progress') {
            onTaskProgressChange(id, Math.round(task.progress * 100));
          }
          if (onTaskUpdate) {
            onTaskUpdate(id, updates);
          }
          return true;
        });

        // 绑定事件处理 - 添加依赖连线
        gantt.attachEvent('onLinkAdd', (id: string, link: any) => {
          if (onTaskDependencyAdd) {
            onTaskDependencyAdd(link.source, link.target);
          }
          return true;
        });

        // 绑定事件处理 - 删除依赖连线
        gantt.attachEvent('onLinkDelete', (id: string, link: any) => {
          if (onTaskDependencyRemove) {
            onTaskDependencyRemove(link.source, link.target);
          }
          return true;
        });

        // 转换并加载初始数据
        const ganttData = {
          data: tasks.map(transformToGanttData),
          links: tasks.flatMap((t) =>
            (t.dependencies || []).map((depId, idx) => ({
              id: `${t.id}-${depId}-${idx}`,
              source: depId,
              target: t.id,
              type: '0',
            }))
          ),
        };
        gantt.parse(ganttData);

        ganttInstanceRef.current = gantt;
      } catch (error) {
        console.error('Failed to load dhtmlx-gantt:', error);
      }
    };

    loadGantt();

    return () => {
      if (ganttInstanceRef.current) {
        ganttInstanceRef.current.clearAll();
      }
    };
  }, []);

  /**
   * 监听 tasks 变化
   * 当任务列表更新时，重新解析并渲染甘特图数据
   */
  useEffect(() => {
    if (ganttInstanceRef.current) {
      const ganttData = {
        data: tasks.map(transformToGanttData),
        links: tasks.flatMap((t) =>
          (t.dependencies || []).map((depId, idx) => ({
            id: `${t.id}-${depId}-${idx}`,
            source: depId,
            target: t.id,
            type: '0',
          }))
        ),
      };
      ganttInstanceRef.current.clearAll();
      ganttInstanceRef.current.parse(ganttData);
    }
  }, [tasks]);

  /**
   * 监听 viewMode 变化
   * 切换甘特图的视图模式（日、周、月、季）
   */
  useEffect(() => {
    if (ganttInstanceRef.current) {
      setViewMode(ganttInstanceRef.current, viewMode);
    }
  }, [viewMode]);

  /**
   * 将内部任务数据转换为甘特图所需的数据格式
   * 
   * @param task - 原始任务数据
   * @returns dhtmlx-gantt 兼容的任务对象
   */
  const transformToGanttData = (task: GanttTask) => {
    const color = task.color || taskColors?.[task.priority || ''];
    return {
      id: task.id,
      text: task.text,
      start_date: task.start_date,
      end_date: task.end_date,
      duration: calculateDuration(task.start_date, task.end_date),
      progress: task.progress,
      parent: task.parent || '',
      $task_color: color,
      ...task,
    };
  };

  /**
   * 计算两个日期之间的持续天数
   * 
   * @param start - 开始日期字符串
   * @param end - 结束日期字符串
   * @returns 持续天数
   */
  const calculateDuration = (start: string, end: string): number => {
    if (!start || !end) return 0;
    const startDate = new Date(start);
    const endDate = new Date(end);
    return Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  };

  /**
   * 设置甘特图的时间刻度视图模式
   * 
   * @param gantt - 甘特图实例
   * @param mode - 视图模式 ('day' | 'week' | 'month' | 'quarter')
   */
  const setViewMode = (gantt: any, mode: GanttViewMode) => {
    switch (mode) {
      case 'day':
        gantt.config.scales = [{ unit: 'day', step: 1, format: '%d %M' }];
        gantt.config.scale_unit = 'day';
        break;
      case 'week':
        gantt.config.scales = [
          { unit: 'week', step: 1, format: 'W%W' },
          { unit: 'day', step: 1, format: '%d' },
        ];
        gantt.config.scale_unit = 'week';
        break;
      case 'month':
        gantt.config.scales = [
          { unit: 'month', step: 1, format: '%F %Y' },
          { unit: 'day', step: 1, format: '%d' },
        ];
        gantt.config.scale_unit = 'month';
        break;
      case 'quarter':
        gantt.config.scales = [
          { unit: 'month', step: 3, format: 'Q%q %Y' },
          { unit: 'month', step: 1, format: '%M' },
        ];
        gantt.config.scale_unit = 'quarter';
        break;
    }
    gantt.render();
  };

  // 暴露方法给父组件
  useImperativeHandle(ref, () => ({
    /** 获取当前甘特图的所有任务数据 */
    getTasks: () => {
      if (ganttInstanceRef.current) {
        const ganttTasks = ganttInstanceRef.current.getTaskByTime();
        return ganttTasks.map((t: any) => ({
          id: t.id,
          text: t.text,
          start_date: ganttInstanceRef.current.templates.format_date(t.start_date),
          end_date: ganttInstanceRef.current.templates.format_date(t.end_date),
          progress: t.progress,
          parent: t.parent,
        }));
      }
      return tasksRef.current;
    },
    /** 更新甘特图任务数据 */
    setTasks: (newTasks: GanttTask[]) => {
      if (ganttInstanceRef.current) {
        const ganttData = {
          data: newTasks.map(transformToGanttData),
          links: newTasks.flatMap((t) =>
            (t.dependencies || []).map((depId, idx) => ({
              id: `${t.id}-${depId}-${idx}`,
              source: depId,
              target: t.id,
              type: '0',
            }))
          ),
        };
        ganttInstanceRef.current.clearAll();
        ganttInstanceRef.current.parse(ganttData);
      }
    },
    /** 切换视图模式 */
    setViewMode: (mode: GanttViewMode) => {
      if (ganttInstanceRef.current) {
        setViewMode(ganttInstanceRef.current, mode);
      }
    },
    /** 放大视图 */
    zoomIn: () => {
      if (ganttInstanceRef.current?.ext?.zoom) {
        ganttInstanceRef.current.ext.zoom.zoomIn();
      }
    },
    /** 缩小视图 */
    zoomOut: () => {
      if (ganttInstanceRef.current?.ext?.zoom) {
        ganttInstanceRef.current.ext.zoom.zoomOut();
      }
    },
    /** 适应屏幕显示所有任务 */
    fitToScreen: () => {
      if (ganttInstanceRef.current) {
        ganttInstanceRef.current.fitTasks();
      }
    },
    /** 导出为 PNG（暂不支持） */
    exportAsPNG: async () => {
      throw new Error('Export as PNG not supported');
    },
    /** 导出为 PDF（暂不支持） */
    exportAsPDF: async () => {
      throw new Error('Export as PDF not supported');
    },
  }));

  return (
    <div className="gantt-chart" style={{ width, height }}>
      {loading && (
        <div className="gantt-loading">
          <Spin size="large" />
        </div>
      )}
      <div ref={containerRef} className="gantt-container" />
    </div>
  );
};

const GanttChartWrapper = forwardRef(GanttChartComponent);

GanttChartWrapper.displayName = 'GanttChart';

export default GanttChartWrapper;
