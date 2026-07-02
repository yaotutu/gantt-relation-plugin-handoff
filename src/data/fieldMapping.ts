export interface FieldMapping {
  id: string;
  name: string;
  start: string;
  end: string;
  predecessors: string;
  owner: string;
  lane: string;
  order: string;
  type: string;
  status: string;
  progress: string;
}

export type DependencyMode = 'field' | 'inferred' | 'none';

export const defaultFieldMapping: FieldMapping = {
  id: '任务ID',
  name: '任务名称',
  start: '开始日期',
  end: '结束日期',
  predecessors: '前置任务',
  owner: '负责人',
  lane: '系统/模块',
  order: '排序',
  type: '任务类型',
  status: '状态',
  progress: '进度',
};

export const realBaseFieldMapping: FieldMapping = {
  id: '任务ID',
  name: '任务名称',
  start: '开始时间',
  end: '计划完成时间',
  predecessors: '前置任务',
  owner: '负责人',
  lane: '排版行',
  order: '图中排序',
  type: '颜色分类',
  status: '当前状态',
  progress: '进度',
};
