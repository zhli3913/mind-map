/**
 * 生成大量测试数据的脚本
 * 运行方式: node scripts/generate-test-data.js
 */

const fs = require('fs');
const path = require('path');

// 创建任务信息
const createTaskInfo = (overrides = {}) => {
  const statuses = ['defining', 'pending', 'inProgress', 'completed'];
  const priorities = ['low', 'normal', 'high'];
  const assignees = ['张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十'];
  const creators = ['系统管理员', '张三', '李四', '王五', '项目经理'];

  const status = overrides.status || statuses[Math.floor(Math.random() * statuses.length)];
  const progress = status === 'completed' ? 100 : status === 'defining' ? 0 : Math.floor(Math.random() * 80) + 10;

  return {
    type: 'task',
    status,
    priority: overrides.priority || priorities[Math.floor(Math.random() * priorities.length)],
    progress,
    startDate: '2026-03-15',
    endDate: '2026-03-22',
    duration: 7,
    assignee: overrides.assignee || assignees[Math.floor(Math.random() * assignees.length)],
    creator: overrides.creator || creators[Math.floor(Math.random() * creators.length)],
    deliverables: overrides.deliverables || (Math.random() > 0.7 ? [
      `文档${Math.floor(Math.random() * 100)}.docx`,
      `报告${Math.floor(Math.random() * 100)}.pdf`
    ] : []),
    ...overrides,
  };
};

// 生成节点
const generateNode = (id, level, parentId = null) => {
  // 根据层级动态决定子节点数量，使总数接近1000
  // 层级0: 18个子节点
  // 层级1: 5个子节点
  // 层级2: 3个子节点
  // 层级3: 2个子节点
  // 层级4: 1个子节点
  // 层级5+: 0个子节点
  let childCount = 0;
  if (level === 0) {
    childCount = 18;
  } else if (level === 1) {
    childCount = 5;
  } else if (level === 2) {
    childCount = 3;
  } else if (level === 3) {
    childCount = 2;
  } else if (level === 4) {
    childCount = 1;
  }
  // 最多6层
  if (level >= 6) childCount = 0;

  const statuses = ['defining', 'pending', 'inProgress', 'completed'];
  const status = statuses[Math.floor(Math.random() * statuses.length)];
  const progress = status === 'completed' ? 100 : status === 'defining' ? 0 : Math.floor(Math.random() * 80) + 10;

  const taskNames = [
    '需求分析', '系统设计', '数据库设计', '接口开发', '前端开发', '后端开发',
    '测试用例', '单元测试', '集成测试', '系统测试', '性能测试', '安全测试',
    '部署上线', '文档编写', '代码审查', '问题修复', '功能优化', '用户体验',
    '数据迁移', '备份恢复', '监控告警', '日志分析', '性能优化', '缓存设计',
    '任务调度', '消息队列', '微服务', '容器化', '持续集成', '持续部署'
  ];

  const node = {
    id: `node${id}`,
    text: taskNames[Math.floor(Math.random() * taskNames.length)] + (id > 100 ? `_${id}` : ''),
    taskInfo: createTaskInfo({ status, progress }),
  };

  // 生成子节点
  if (childCount > 0) {
    node.children = [];
    for (let i = 0; i < childCount; i++) {
      node.children.push(generateNode(`${id}-${i + 1}`, level + 1, id));
    }
  }

  return node;
};

// 生成测试数据
const generateTestData = () => {
  console.log('开始生成测试数据...');

  const root = {
    id: 'root',
    text: '大型项目计划',
    taskInfo: createTaskInfo({ status: 'inProgress', progress: 30, assignee: '项目经理', creator: 'CEO' }),
    children: []
  };

  // 生成根节点的子节点
  const rootChildrenCount = 10;
  for (let i = 0; i < rootChildrenCount; i++) {
    root.children.push(generateNode(i + 1, 1, 'root'));
  }

  // 统计节点数量
  const countNodes = (node) => {
    let count = 1;
    if (node.children) {
      for (const child of node.children) {
        count += countNodes(child);
      }
    }
    return count;
  };

  const totalNodes = countNodes(root);
  console.log(`生成完成！总共 ${totalNodes} 个节点`);

  return root;
};

// 生成数据并保存
const data = generateTestData();
const outputPath = path.join(__dirname, '..', 'src', 'data', 'large-test-data.json');
fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
console.log(`数据已保存到: ${outputPath}`);
