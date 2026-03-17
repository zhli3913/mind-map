import React from 'react';
import { Modal, Typography } from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';

const { Text } = Typography;

/**
 * 删除节点模态框组件
 * 
 * 用于在删除节点前进行二次确认。
 * 如果节点包含子节点，会显示特定的警告信息，提示用户所有子节点也将被删除。
 */
interface DeleteNodeModalProps {
  /** 控制模态框的显示与隐藏 */
  visible: boolean;
  /** 要删除的节点名称，用于在提示中显示 */
  nodeText: string;
  /** 
   * 节点是否包含子节点
   * 如果为 true，会显示额外的警告信息
   */
  hasChildren: boolean;
  /** 点击确认删除按钮的回调 */
  onOk: () => void;
  /** 点击取消按钮的回调 */
  onCancel: () => void;
}

const DeleteNodeModal: React.FC<DeleteNodeModalProps> = ({
  visible,
  nodeText,
  hasChildren,
  onOk,
  onCancel
}) => {
  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ExclamationCircleOutlined style={{ color: '#faad14', fontSize: 20 }} />
          <span>确认删除节点</span>
        </div>
      }
      open={visible}
      onOk={onOk}
      onCancel={onCancel}
      okText="确认删除"
      cancelText="取消"
      okButtonProps={{ danger: true }}
      width={400}
    >
      <div style={{ padding: '16px 0' }}>
        <p>
          确定要删除节点 <Text strong>{nodeText}</Text> 吗？
        </p>
        {hasChildren ? (
          <p style={{ color: '#ff4d4f' }}>
            警告：此节点包含子节点，删除将同时删除所有子节点！
          </p>
        ) : (
          <p style={{ color: '#666' }}>
            此操作无法撤销。
          </p>
        )}
      </div>
    </Modal>
  );
};

export default DeleteNodeModal;
