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
