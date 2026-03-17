/**
 * 任务输入定义面板
 */
import React, { useState } from 'react';
import { 
  Table, 
  Button, 
  Typography, 
  Modal,
  Form, 
  Input, 
  Select, 
  Popconfirm,
  message
} from 'antd';
import { 
  DeleteOutlined,
} from '@ant-design/icons';
import type { TaskPanelProps, TaskInput } from '@/types/mindmap.ts';
import { generateId, TASK_INPUT_TYPE } from '@/utils/mindmap.ts';
import './TaskInputPanel.css';

const { Title, Text } = Typography;
const { Option } = Select;

const TaskInputPanel: React.FC<TaskPanelProps> = ({
  node,
  visible = true,
  onTaskInfoChange,
  onClose,
  onAdd,
}) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();

  // 暴露打开弹窗的方法给父组件
  React.useEffect(() => {
    if (onAdd) {
      // 将打开弹窗的方法绑定到 onAdd.current
      (onAdd as any).current.openModal = () => setIsModalVisible(true);
    }
  }, [onAdd]);

  // 包装任务信息变化回调，传入 syncToParent=false 不触发画布刷新
  const handleTaskInfoChange = (nodeId: string, taskInfo: any) => {
    onTaskInfoChange?.(nodeId, taskInfo, false);
  };

  if (!visible || !node || !node.taskInfo) return null;

  const inputs = node.taskInfo.inputs || [];

  // 处理添加输入
  const handleAdd = () => {
    form.validateFields().then((values) => {
      const newInput: TaskInput = {
        id: generateId(),
        name: values.name,
        type: values.type,
        content: values.content,
      };

      const newInputs = [...inputs, newInput];
      handleTaskInfoChange(node.id, { ...node.taskInfo!, inputs: newInputs });

      message.success('添加成功');
      setIsModalVisible(false)
      form.resetFields();
      // 不关闭弹窗，保持打开状态
    });
  };

  // 处理删除输入
  const handleDelete = (id: string) => {
    const newInputs = inputs.filter(item => item.id !== id);
    handleTaskInfoChange(node.id, { ...node.taskInfo!, inputs: newInputs });
    message.success('删除成功');
  };

  const columns = [
    {
      title: '输入名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '输入类型',
      dataIndex: 'type',
      key: 'type',
      render: (text: string) => {
        const opt = TASK_INPUT_TYPE.find(o => o.value === text);
        return <Tag color="blue">{opt?.label || text}</Tag>;
      },
    },
    {
      title: '输入内容',
      dataIndex: 'content',
      key: 'content',
      ellipsis: true,
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: any, record: TaskInput) => (
        <Popconfirm
          title="确定要删除这条输入定义吗?"
          onConfirm={() => handleDelete(record.id)}
          okText="确定"
          cancelText="取消"
        >
          <Button type="text" danger icon={<DeleteOutlined />} size="small" />
        </Popconfirm>
      ),
    },
  ];

  // 自定义 Tag 组件避免与 antd 冲突
  function Tag({ color, children }: { color: string, children: React.ReactNode }) {
    return (
      <span style={{ 
        display: 'inline-block', 
        padding: '0 8px', 
        fontSize: '12px', 
        lineHeight: '20px', 
        borderRadius: '4px', 
        background: color === 'blue' ? '#e6f7ff' : '#f5f5f5', 
        color: color === 'blue' ? '#1890ff' : '#666',
        border: `1px solid ${color === 'blue' ? '#91d5ff' : '#d9d9d9'}`
      }}>
        {children}
      </span>
    );
  }

  return (
    <div className="task-input-panel">
      <div className="panel-content customScrollbar">
        <Table
          columns={columns}
          dataSource={inputs}
          rowKey="id"
          pagination={false}
          size="small"
          bordered={false}
          locale={{ emptyText: '暂无数据' }}
        />
      </div>

      <Modal
        title="添加任务输入"
        open={isModalVisible}
        onOk={handleAdd}
        onCancel={() => setIsModalVisible(false)}
        okText="添加"
        cancelText="取消"
        destroyOnClose={false}
        maskClosable={false}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="输入名称"
            rules={[{ required: true, message: '请输入输入名称' }]}
          >
            <Input placeholder="例如：需求文档" />
          </Form.Item>
          <Form.Item
            name="type"
            label="输入类型"
            initialValue="document"
          >
            <Select>
              {TASK_INPUT_TYPE.map(opt => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="content"
            label="输入内容"
            rules={[{ required: true, message: '请输入内容描述' }]}
          >
            <Input.TextArea rows={4} placeholder="描述输入内容的具体要求或链接..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TaskInputPanel;
