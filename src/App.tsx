import React, { useState, useEffect } from 'react';
import MindMapProject from './components/MindMapProject';
import type { MindMapNode, TaskInfo } from './types/mindmap';
import './App.css';

// 导入示例数据
import smallData from './data/mock-data.json';
import largeData from './data/large-test-data.json';

// 选择使用哪个数据集: 'small' 或 'large'
const DATA_SOURCE: 'small' | 'large' = 'small';

function App() {
  const [mindMapData, setMindMapData] = useState<MindMapNode | null>(null);

  // 根据配置加载数据
  useEffect(() => {
    const data = DATA_SOURCE === 'large' ? largeData : smallData;
    console.log(`加载数据: ${DATA_SOURCE}, 节点数统计中...`);

    // 统计节点数量
    const countNodes = (node: any): number => {
      let count = 1;
      if (node.children && node.children.length > 0) {
        for (const child of node.children) {
          count += countNodes(child);
        }
      }
      return count;
    };

    const nodeCount = countNodes(data);
    console.log(`总节点数: ${nodeCount}`);

    setMindMapData(data as MindMapNode);
  }, []);

  // 处理数据变化
  const handleDataChange = (data: MindMapNode) => {
    setMindMapData(data);
    console.log('数据变化:', data);
  };

  if (!mindMapData) {
    return <div>加载中...</div>;
  }

  return (
    <div className="app-container">
      <MindMapProject
        data={mindMapData}
        onDataChange={handleDataChange}
        width="100%"
        height="100%"
      />
    </div>
  );
}

export default App;
