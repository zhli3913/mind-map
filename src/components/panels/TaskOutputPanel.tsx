/**
 * 任务输出（交付物要求）定义面板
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
  Empty,
  Popconfirm,
  message
} from 'antd';
import { 
  PlusOutlined, 
  DeleteOutlined, 
  ExportOutlined,
} from '@ant-design/icons';
import type { TaskPanelProps, TaskOutput } from '../../types/mindmap';
import { generateId, TASK_OUTPUT_EXEC_MODE, TASK_OUTPUT_FILE_TYPE } from '../../utils/mindmap';
import './TaskInputPanel.css'; // 复用 TaskInputPanel 的样式

const { Title, Text } = Typography;
const { Option } = Select;

const TaskOutputPanel: React.FC<TaskPanelProps> = ({
  node,
  visible = true,
  onTaskInfoChange,
  onAdd,
}) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();

  // 暴露打开弹窗的方法给父组件
  React.useEffect(() => {
    if (onAdd) {
      (onAdd as any).current.openModal = () => setIsModalVisible(true);
    }
  }, [onAdd]);

  // 包装任务信息变化回调，传入 syncToParent=false 不触发画布刷新
  const handleTaskInfoChange = (nodeId: string, taskInfo: any) => {
    onTaskInfoChange?.(nodeId, taskInfo, false);
  };

  if (!visible || !node || !node.taskInfo) return null;

  const outputs = node.taskInfo.outputs || [];

  // 处理添加输出
  const handleAdd = () => {
    form.validateFields().then((values) => {
      const newOutput: TaskOutput = {
        id: generateId(),
        name: values.name,
        method: values.method,
        fileType: values.fileType,
      };

      const newOutputs = [...outputs, newOutput];
      handleTaskInfoChange(node.id, { ...node.taskInfo!, outputs: newOutputs });

      message.success('添加成功');
      form.resetFields();
      // 不关闭弹窗，保持打开状态
    });
  };

  // 处理删除输出
  const handleDelete = (id: string) => {
    const newOutputs = outputs.filter(item => item.id !== id);
    handleTaskInfoChange(node.id, { ...node.taskInfo!, outputs: newOutputs });
    message.success('删除成功');
  };

  const columns = [
    {
      title: '输出名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '推荐执行方式',
      dataIndex: 'method',
      key: 'method',
      render: (text: string) => {
        const opt = TASK_OUTPUT_EXEC_MODE.find(o => o.value === text);
        return <Text type="secondary">{opt?.label || '-'}</Text>;
      },
    },
    {
      title: '文件类型',
      dataIndex: 'fileType',
      key: 'fileType',
      render: (text: string) => {
        const opt = TASK_OUTPUT_FILE_TYPE.find(o => o.value === text);
        return <Tag>{opt?.label || text || '-'}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: any, record: TaskOutput) => (
        <Popconfirm
          title="确定要删除这条输出定义吗?"
          onConfirm={() => handleDelete(record.id)}
          okText="确定"
          cancelText="取消"
        >
          <Button type="text" danger icon={<DeleteOutlined />} size="small" />
        </Popconfirm>
      ),
    },
  ];

  // 自定义 Tag 组件
  function Tag({ children }: { children: React.ReactNode }) {
    return (
      <span style={{ 
        display: 'inline-block', 
        padding: '0 8px', 
        fontSize: '12px', 
        lineHeight: '20px', 
        borderRadius: '4px', 
        background: '#f5f5f5', 
        color: '#666',
        border: '1px solid #d9d9d9'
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
          dataSource={outputs}
          rowKey="id"
          pagination={false}
          size="small"
          bordered={false}
          locale={{ emptyText: '暂无数据' }}
        />
      </div>

      <Modal
        title="添加任务输出"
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
            label="输出名称"
            rules={[{ required: true, message: '请输入输出名称' }]}
          >
            <Input placeholder="例如：设计图纸" />
          </Form.Item>
          <Form.Item
            name="method"
            label="推荐执行方式"
          >
            <Select placeholder="选择执行方式">
              {TASK_OUTPUT_EXEC_MODE.map(opt => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="fileType"
            label="文件类型"
          >
             <Select placeholder="选择文件类型">
              {TASK_OUTPUT_FILE_TYPE.map(opt => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TaskOutputPanel;
