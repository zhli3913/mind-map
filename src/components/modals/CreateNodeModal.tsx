import React, { useState, useEffect } from 'react';
import { Modal, Input, Select, Divider } from 'antd';
import { CheckCircleOutlined, BranchesOutlined, SwapOutlined, QuestionCircleOutlined, FileTextOutlined } from '@ant-design/icons';
import type { NodeType, MindMapNode } from '../../types/mindmap';
import './CreateNodeModal.css';

/**
 * 创建节点模态框组件
 * 
 * 用于在思维导图中创建新的节点，支持创建同级节点（brother）和子节点（child）。
 * 提供多种节点类型选择，如任务节点、并行节点、串行节点等。
 */
interface CreateNodeModalProps {
  /** 控制模态框的显示与隐藏 */
  visible: boolean;
  /** 
   * 创建节点的类型
   * - 'brother': 创建同级节点
   * - 'child': 创建子节点
   * @default 'child'
   */
  nodeType?: 'brother' | 'child';
  /** 
   * 点击确认按钮的回调
   * @param node - 新创建的节点数据（包含类型、文本等）
   */
  onOk: (node: Partial<MindMapNode>) => void;
  /** 点击取消按钮的回调 */
  onCancel: () => void;
}

/**
 * 节点类型配置选项
 * 包含每种节点类型的值、标签、图标和描述信息
 */
const NODE_TYPE_OPTIONS = [
  { value: 'task', label: '任务节点', icon: <CheckCircleOutlined />, description: '普通任务节点' },
  { value: 'parallel', label: '并行节点', icon: <SwapOutlined />, description: '多个子节点同时进行' },
  { value: 'serial', label: '串行节点', icon: <BranchesOutlined />, description: '多个子节点按顺序进行' },
  { value: 'condition', label: '条件判断', icon: <QuestionCircleOutlined />, description: '有分支判断的节点' },
  { value: 'rollback', label: '回退节点', icon: <FileTextOutlined />, description: '可循环回退的节点' },
];

/**
 * 创建节点的模态框组件
 * 
 * 此组件允许用户输入新节点的名称并选择节点类型。
 * 它会在每次打开时重置输入状态。
 */
const CreateNodeModal: React.FC<CreateNodeModalProps> = ({
  visible,
  nodeType = 'child',
  onOk,
  onCancel
}) => {
  /** 当前选中的节点类型 */
  const [selectedType, setSelectedType] = useState<NodeType>('task');
  /** 输入的节点名称 */
  const [nodeName, setNodeName] = useState('');

  /**
   * 监听 visible 变化
   * 当模态框显示时，重置表单状态（类型设为任务，名称清空）
   */
  useEffect(() => {
    if (visible) {
      setSelectedType('task');
      setNodeName('');
    }
  }, [visible]);

  /**
   * 处理确认操作
   * 验证节点名称是否为空，然后调用 onOk 回调传递新节点数据
   */
  const handleOk = () => {
    if (!nodeName.trim()) {
      return;
    }

    onOk({
      nodeType: selectedType,
      text: nodeName.trim(),
      children: selectedType !== 'task' ? [] : undefined
    });
  };

  /**
   * 处理取消操作
   * 重置表单状态并调用 onCancel 回调
   */
  const handleCancel = () => {
    setSelectedType('task');
    setNodeName('');
    onCancel();
  };

  const handleSelectChange = (value: NodeType) => {
    setSelectedType(value);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNodeName(e.target.value);
  };

  return (
    <Modal
      title={nodeType === 'brother' ? '插入同级节点' : '插入子节点'}
      open={visible}
      onOk={handleOk}
      onCancel={handleCancel}
      okText="确认"
      cancelText="取消"
      okButtonProps={{ disabled: !nodeName.trim() }}
      width={480}
      className="create-node-modal"
    >
      <div className="modal-content">
        {/* 节点类型选择 - 下拉框 */}
        <div className="form-section">
          <label className="section-label">
            节点类型 <span className="required">*</span>
          </label>
          <Select
            value={selectedType}
            onChange={handleSelectChange}
            style={{ width: '100%' }}
            placeholder="请选择节点类型"
          >
            {NODE_TYPE_OPTIONS.map((option) => (
              <Select.Option key={option.value} value={option.value}>
                <div className="node-type-option">
                  <span className="node-type-icon">{option.icon}</span>
                  <span className="node-type-label">{option.label}</span>
                </div>
              </Select.Option>
            ))}
          </Select>
          <div className="node-type-description">
            {NODE_TYPE_OPTIONS.find(opt => opt.value === selectedType)?.description}
          </div>
        </div>

        <Divider />

        {/* 节点名称 */}
        <div className="form-section">
          <label className="section-label">
            节点名称 <span className="required">*</span>
          </label>
          <Input
            placeholder="请输入节点名称"
            value={nodeName}
            onChange={handleNameChange}
            maxLength={100}
            showCount
          />
        </div>
      </div>
    </Modal>
  );
};

export default CreateNodeModal;
