/**
 * 任务属性面板组件
 * 参考 XMind UI 风格
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Form,
  Select,
  InputNumber,
  Input,
  Slider,
  DatePicker,
  Tag,
  Space,
  Button,
  Divider,
  Progress,
  Typography,
  Row,
  Col,
  Descriptions,
  message
} from 'antd';
import {
  PlusOutlined,
  CalendarOutlined,
  UserOutlined,
  ClockCircleOutlined,
  TagOutlined,
  FlagOutlined,
  AppstoreOutlined,
  NumberOutlined,
  RiseOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons';
import type { TaskPanelProps, TaskInfo } from '../../types/mindmap';
import { 
  calculateChildrenProgress, 
  TASK_STATUS, 
  TASK_IMPORTANCE, 
  TASK_LEVEL, 
  TASK_ROLE 
} from '../../utils/mindmap';
import dayjs from 'dayjs';
import './TaskPanel.css';

const { Text } = Typography;

/**
 * 任务属性面板组件
 * 参考 XMind UI 风格
 * 
 * 负责展示和编辑任务节点的详细信息，包括：
 * - 任务状态、优先级、进度
 * - 时间安排（开始/结束时间、工期）
 * - 人员分配（角色、执行人）
 * - 绩效指标（权重、绩效值）
 */
const TaskPanel: React.FC<TaskPanelProps> = ({
  node,
  visible = true,
  isEditing = false,
  onToggleEdit,
  onTaskInfoChange,
  onNodeTextChange,
  onConvertToTask,
}) => {
  const [form] = Form.useForm();
  const [nodeText, setNodeText] = useState('');

  // 判断显示状态
  const showEmpty = !node;
  const showConvertButton = node && !node.taskInfo;
  const showTaskForm = node && node.taskInfo;

  // 判断是否有子节点（用于控制编辑权限）
  // 有子节点的任务，其进度和状态通常由子任务聚合而来，因此部分字段可能禁用
  const hasChildren = useMemo(() => {
    return node?.children && node.children.length > 0;
  }, [node]);

  // 获取子任务进度汇总
  const childrenProgress = useMemo(() => {
    if (node) {
      return calculateChildrenProgress(node);
    }
    return { completed: 0, total: 0, progress: 0 };
  }, [node]);

  // 初始化表单数据
  // 当选中节点变化或进入编辑模式时，重置表单值
  useEffect(() => {
    if (node) {
      setNodeText(node.text);
    }
    if (node?.taskInfo) {
      form.setFieldsValue({
        type: node.taskInfo.type,
        status: node.taskInfo.status,
        priority: node.taskInfo.priority,
        progress: node.taskInfo.progress,
        assignee: node.taskInfo.assignee,
        executor: node.taskInfo.executor,
        role: node.taskInfo.role,
        level: node.taskInfo.level,
        weight: node.taskInfo.weight,
        performance: node.taskInfo.performance,
        startDate: node.taskInfo.startDate ? dayjs(node.taskInfo.startDate) : undefined,
        endDate: node.taskInfo.endDate ? dayjs(node.taskInfo.endDate) : undefined,
        duration: node.taskInfo.duration,
        tags: node.taskInfo.tags,
      });
    }
  }, [node, form]);

  /**
   * 处理保存操作
   * 收集表单数据，并调用 onTaskInfoChange 通知父组件更新
   */
  const handleSave = () => {
    if (!node || !node.taskInfo) return;

    form.validateFields().then((values) => {
      // 创建任务信息更新对象
      // 注意：duration 和 progress 由父组件根据子节点自动计算，这里不设置
      const taskInfoUpdates: Partial<TaskInfo> = {
        status: values.status,
        priority: values.priority,
        progress: hasChildren ? node.taskInfo.progress : values.progress,
        assignee: values.assignee,
        executor: values.executor,
        role: values.role,
        level: values.level,
        weight: values.weight,
        performance: values.performance,
        startDate: values.startDate ? values.startDate.format('YYYY-MM-DD') : undefined,
        endDate: values.endDate ? values.endDate.format('YYYY-MM-DD') : undefined,
        duration: node.taskInfo.duration,
        tags: values.tags,
      };

      // 更新任务信息
      if (onTaskInfoChange) {
        onTaskInfoChange(node.id, { ...node.taskInfo, ...taskInfoUpdates } as TaskInfo);
      }

      // 更新节点文本
      if (onNodeTextChange && nodeText !== node.text) {
        onNodeTextChange(node.id, nodeText);
      }

      message.success('保存成功');
      onToggleEdit?.();
    }).catch((error) => {
      console.error('[TaskPanel] 保存失败:', error);
    });
  };

  // 获取标签文本
  const getLabel = (options: any[], value: string) => {
    const opt = options.find(o => o.value === value);
    return opt ? opt.label : value;
  };
  
  // 获取带颜色的标签
  const getColorLabel = (options: any[], value: string) => {
    const opt = options.find(o => o.value === value);
    if (!opt) return value;
    return <Tag color={opt.color} style={{ marginRight: 0 }}>{opt.label}</Tag>;
  };

  // 渲染只读字段辅助函数
  const renderReadOnlyField = (label: string, content: React.ReactNode, icon?: React.ReactNode) => (
    <div className="readonly-field" style={{ marginBottom: 12 }}>
      <div style={{ color: '#8c8c8c', fontSize: 12, marginBottom: 4, display: 'flex', alignItems: 'center' }}>
        {icon && <span style={{ marginRight: 4, fontSize: 12 }}>{icon}</span>}
        {label}
      </div>
      <div style={{ color: '#262626', fontSize: 14, minHeight: 22 }}>
        {content}
      </div>
    </div>
  );

  // 节点类型映射
  const NODE_TYPE_LABELS: Record<string, string> = {
    'task': '任务节点',
    'parallel': '并行节点',
    'serial': '串行节点',
    'condition': '条件判断',
    'rollback': '回退节点'
  };

  if (!visible) return null;

  if (showEmpty) {
    return (
      <div className="xmind-task-panel">
        <div className="no-selection">
          <div style={{ fontSize: 24, marginBottom: 12 }}>🖱️</div>
          请选择一个节点
          <div style={{ fontSize: 12, marginTop: 8, opacity: 0.6 }}>查看或编辑任务信息</div>
        </div>
      </div>
    );
  }

  return (
    <div className="xmind-task-panel">
      <div className="panel-body customScrollbar">
        {/* 节点不是任务 */}
        {showConvertButton && (
          <div className="convert-box">
            <div style={{ fontSize: 24 }}>📋</div>
            <Text type="secondary">将此节点转换为任务以跟踪进度</Text>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => node && onConvertToTask?.(node.id)}
            >
              转换为任务
            </Button>
          </div>
        )}

        {/* 任务详情 */}
        {showTaskForm && node && (
          <>
            {/* 节点名称（可编辑） */}
            <div className="node-name" style={{ marginBottom: 24 }}>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>任务名称</Text>
              {isEditing ? (
                 <Input 
                   value={nodeText} 
                   onChange={(e) => setNodeText(e.target.value)}
                   prefix={<ClockCircleOutlined style={{ color: 'rgba(0,0,0,0.25)' }} />}
                   style={{ fontSize: 16, fontWeight: 500 }}
                 />
              ) : (
                <div style={{ padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
                    <Text strong style={{ fontSize: 16 }}>
                       <ClockCircleOutlined style={{ marginRight: 8 }} />
                       {node.text}
                    </Text>
                </div>
              )}
            </div>

            {/* 节点类型（只读） */}
            <div style={{ marginBottom: 24 }}>
              {renderReadOnlyField('节点类型', <Tag color="default">{NODE_TYPE_LABELS[node.nodeType || 'task'] || '任务节点'}</Tag>, <AppstoreOutlined />)}
            </div>

            {isEditing ? (
              <Form
                form={form}
                layout="vertical"
                className="task-form"
              >
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="role" label="执行角色">
                      <Select placeholder="选择角色">
                        {TASK_ROLE.map(opt => (
                          <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item name="executor" label="执行人">
                       <Input placeholder="执行人" />
                    </Form.Item>
                  </Col>
                </Row>

                <div className="date-range">
                  <Form.Item label="任务时间" style={{ flex: 1, marginBottom: 0 }}>
                     <div style={{ display: 'flex', alignItems: 'center' }}>
                        <Form.Item 
                          name="startDate" 
                          noStyle
                          dependencies={['endDate']}
                        >
                          <DatePicker 
                            style={{ width: '100%' }} 
                            placeholder="开始时间"
                            disabledDate={(current) => {
                              const endDate = form.getFieldValue('endDate');
                              return endDate ? current && current.isAfter(endDate, 'day') : false;
                            }}
                          />
                        </Form.Item>
                        <span style={{ margin: '0 8px', color: '#999' }}>→</span>
                        <Form.Item 
                          name="endDate" 
                          noStyle
                          dependencies={['startDate']}
                        >
                          <DatePicker 
                            style={{ width: '100%' }} 
                            placeholder="结束时间"
                            disabledDate={(current) => {
                              const startDate = form.getFieldValue('startDate');
                              return startDate ? current && current.isBefore(startDate, 'day') : false;
                            }}
                          />
                        </Form.Item>
                     </div>
                  </Form.Item>
                </div>
                <div style={{ marginBottom: 24 }}></div>

                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="priority" label="重要度">
                      <Select>
                        {TASK_IMPORTANCE.map(opt => (
                           <Select.Option key={opt.value} value={opt.value}>
                             <span style={{ color: opt.color }}>{opt.label}</span>
                           </Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item name="level" label="任务层级">
                      <Select placeholder="选择层级">
                        {TASK_LEVEL.map(opt => (
                          <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="status" label="任务状态">
                      <Select disabled={hasChildren}>
                        {TASK_STATUS.map(opt => (
                          <Select.Option key={opt.value} value={opt.value}>
                            <Tag color={opt.color}>{opt.label}</Tag>
                          </Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item name="progress" label="完成进度">
                      <InputNumber 
                        min={0} 
                        max={100} 
                        formatter={value => `${value}%`}
                        parser={value => value?.replace('%', '') as unknown as number}
                        style={{ width: '100%' }} 
                        disabled={hasChildren}
                      />
                    </Form.Item>
                  </Col>
                </Row>
                {hasChildren && (
                    <div style={{ 
                        fontSize: 12, 
                        color: '#faad14', 
                        marginTop: -16, 
                        marginBottom: 24,
                        padding: '4px 8px',
                        background: '#fffbe6',
                        border: '1px solid #ffe58f',
                        borderRadius: 2
                    }}>
                        <ExclamationCircleOutlined style={{ marginRight: 4 }} />
                        状态和进度由子任务自动计算
                    </div>
                )}

                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="weight" label="权重值">
                      <InputNumber min={0} style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item name="performance" label="绩效值">
                      <InputNumber min={0} style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                </Row>

                {childrenProgress.total > 0 && (
                   <div style={{ marginBottom: 24, padding: '12px', background: '#f5f5f5', borderRadius: 4 }}>
                      <div style={{ fontSize: 12, marginBottom: 4, color: '#666' }}>
                        子任务进度 ({childrenProgress.completed}/{childrenProgress.total})
                      </div>
                      <Progress
                        percent={childrenProgress.progress}
                        size="small"
                        strokeColor="#52c41a"
                      />
                   </div>
                )}

                {/* 保存和取消按钮 */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
                  <Button onClick={() => onToggleEdit?.()}>
                    取消
                  </Button>
                  <Button type="primary" onClick={handleSave}>
                    保存
                  </Button>
                </div>
              </Form>
            ) : (
              <div className="readonly-view">
                <Row gutter={16}>
                  <Col span={12}>
                    {renderReadOnlyField('执行角色', node.taskInfo.role ? getLabel(TASK_ROLE, node.taskInfo.role) : '-', <UserOutlined />)}
                  </Col>
                  <Col span={12}>
                    {renderReadOnlyField('执行人', node.taskInfo.executor || '-', <UserOutlined />)}
                  </Col>
                </Row>

                <div className="readonly-section-divider" style={{ margin: '8px 0', borderTop: '1px dashed #f0f0f0' }} />

                <Row gutter={16}>
                   <Col span={24}>
                      {renderReadOnlyField('任务时间', (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Space>
                              <span>{node.taskInfo.startDate || '未设置'}</span>
                              <span style={{ color: '#ccc' }}>→</span>
                              <span>{node.taskInfo.endDate || '未设置'}</span>
                            </Space>
                            {node.taskInfo.duration !== undefined && (
                                <Tag color="blue" style={{ marginLeft: 8 }}>{node.taskInfo.duration}天</Tag>
                            )}
                        </div>
                      ), <CalendarOutlined />)}
                   </Col>
                </Row>

                <div className="readonly-section-divider" style={{ margin: '8px 0', borderTop: '1px dashed #f0f0f0' }} />

                <Row gutter={16}>
                  <Col span={12}>
                    {renderReadOnlyField('重要度', getColorLabel(TASK_IMPORTANCE, node.taskInfo.priority) || '-', <FlagOutlined />)}
                  </Col>
                  <Col span={12}>
                    {renderReadOnlyField('任务层级', getLabel(TASK_LEVEL, node.taskInfo.level) || '-', <AppstoreOutlined />)}
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col span={12}>
                    {renderReadOnlyField('任务状态', getColorLabel(TASK_STATUS, node.taskInfo.status) || '-', <TagOutlined />)}
                  </Col>
                  <Col span={12}>
                    {renderReadOnlyField('完成进度', <Progress percent={node.taskInfo.progress} size="small" />, <ClockCircleOutlined />)}
                  </Col>
                </Row>
                
                <Row gutter={16}>
                  <Col span={12}>
                    {renderReadOnlyField('权重值', node.taskInfo.weight || 0, <NumberOutlined />)}
                  </Col>
                  <Col span={12}>
                     {renderReadOnlyField('绩效值', node.taskInfo.performance || 0, <RiseOutlined />)}
                  </Col>
                </Row>

                 {childrenProgress.total > 0 && (
                   <div style={{ marginTop: 8, padding: '12px', background: '#f5f5f5', borderRadius: 4 }}>
                      <div style={{ fontSize: 12, marginBottom: 4, color: '#666' }}>
                        子任务进度 ({childrenProgress.completed}/{childrenProgress.total})
                      </div>
                      <Progress
                        percent={childrenProgress.progress}
                        size="small"
                        strokeColor="#52c41a"
                      />
                   </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default TaskPanel;