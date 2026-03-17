import React from 'react';
import type { MindMapLayout } from '../../types/mindmap';
import './StructurePanel.css';

// 导入图片资源
import logicalStructureImg from '../../assets/img/structures/logicalStructure.jpg';
import logicalStructureLeftImg from '../../assets/img/structures/logicalStructureLeft.jpg';
import mindMapImg from '../../assets/img/structures/mindMap.jpg';
import organizationStructureImg from '../../assets/img/structures/organizationStructure.jpg';
import catalogOrganizationImg from '../../assets/img/structures/catalogOrganization.jpg';
import timelineImg from '../../assets/img/structures/timeline.jpg';
import timeline2Img from '../../assets/img/structures/timeline2.jpg';
import fishboneImg from '../../assets/img/structures/fishbone.jpg';
import rightFishboneImg from '../../assets/img/structures/rightFishbone.jpg';
import verticalTimelineImg from '../../assets/img/structures/verticalTimeline.jpg';

interface StructurePanelProps {
  currentLayout: MindMapLayout;
  onLayoutChange: (layout: MindMapLayout) => void;
  width?: string | number;
}

interface StructureOption {
  key: string; // 唯一标识
  layout: MindMapLayout; // 对应的布局类型
  img: string; // 预览图
  label: string; // 显示名称
}

interface StructureGroup {
  title: string;
  items: StructureOption[];
}

// 布局配置
const STRUCTURE_GROUPS: StructureGroup[] = [
  {
    title: '逻辑结构图',
    items: [
      { key: 'logicalStructure', layout: 'logicalStructure', img: logicalStructureImg, label: '逻辑结构图' },
      { key: 'logicalStructureLeft', layout: 'logicalStructureLeft', img: logicalStructureLeftImg, label: '向左逻辑结构图' }, // 暂时复用 layout
    ]
  },
  {
    title: '思维导图',
    items: [
      { key: 'mindMap', layout: 'mindMap', img: mindMapImg, label: '思维导图' },
    ]
  },
  {
    title: '组织结构图',
    items: [
      { key: 'organizationStructure', layout: 'organizationChart', img: organizationStructureImg, label: '组织结构图' },
    ]
  },
  {
    title: '目录组织图',
    items: [
      { key: 'catalogOrganization', layout: 'catalogOrganization', img: catalogOrganizationImg, label: '目录组织图' },
    ]
  },
  {
    title: '时间轴',
    items: [
      { key: 'timeline', layout: 'timeline', img: timelineImg, label: '水平时间轴' },
      { key: 'timeline2', layout: 'timeline2', img: timeline2Img, label: '水平时间轴2' }, // 复用
      { key: 'verticalTimeline', layout: 'verticalTimeline', img: verticalTimelineImg, label: '垂直时间轴' },
    ]
  },
  {
    title: '鱼骨图',
    items: [
      { key: 'fishbone', layout: 'fishbone', img: fishboneImg, label: '鱼骨图' },
    ]
  }
];

const StructurePanel: React.FC<StructurePanelProps> = ({
  currentLayout,
  onLayoutChange,
  width = '100%',
}) => {
  return (
    <div className="structure-panel" style={{ width }}>
      <div className="customScrollbar" style={{ flex: 1, overflowY: 'auto' }}>
        {STRUCTURE_GROUPS.map((group) => (
          <div key={group.title} className="structure-group">
            <div className="structure-group-title">{group.title}</div>
            <div className="structure-grid">
              {group.items.map((item) => (
                <div
                  key={item.key}
                  className={`structure-item ${currentLayout === item.layout ? 'active' : ''}`}
                  onClick={() => onLayoutChange(item.layout)}
                  title={item.label}
                >
                  <img src={item.img} alt={item.label} className="structure-img" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StructurePanel;
