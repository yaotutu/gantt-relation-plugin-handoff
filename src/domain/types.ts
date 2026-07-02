export type TaskStatus = 'not-started' | 'in-progress' | 'done' | 'delayed';

export type TaskType = 'requirement' | 'development' | 'integration' | 'test' | 'release';

export interface GanttTask {
  id: string;
  name: string;
  start: string;
  end: string;
  owner?: string;
  lane?: string;
  order?: number;
  type?: TaskType;
  status?: TaskStatus;
  progress?: number;
  predecessors?: string[];
}

export interface LayoutOptions {
  weekWidth: number;
  laneHeaderWidth: number;
  rowHeight: number;
  laneGap: number;
  barHeight: number;
  topPadding: number;
  leftPadding: number;
  dayWidth?: number;
}

export interface WeekColumn {
  index: number;
  label: string;
  start: Date;
  end: Date;
  x: number;
  width: number;
}

export interface TaskBar {
  task: GanttTask;
  x: number;
  y: number;
  width: number;
  height: number;
  lane: string;
}

export interface DependencyEdge {
  id: string;
  from: string;
  to: string;
  path: string;
}

export interface LaneLayout {
  name: string;
  y: number;
  height: number;
  taskIds: string[];
}

export interface DiagramLayout {
  weeks: WeekColumn[];
  lanes: LaneLayout[];
  bars: TaskBar[];
  edges: DependencyEdge[];
  width: number;
  height: number;
}
