import type {
  DependencyEdge,
  DiagramLayout,
  GanttTask,
  LaneLayout,
  LayoutOptions,
  TaskBar,
  WeekColumn,
} from './types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;
const DEFAULT_LANE = '未分组';

export function buildDiagramLayout(tasks: GanttTask[], options: LayoutOptions): DiagramLayout {
  if (tasks.length === 0) {
    const timelineStartX = options.leftPadding + options.laneHeaderWidth;
    return {
      weeks: [],
      lanes: [],
      bars: [],
      edges: [],
      width: timelineStartX + options.leftPadding,
      height: options.topPadding + options.leftPadding,
    };
  }

  const dayWidth = options.dayWidth ?? options.weekWidth / DAYS_PER_WEEK;
  const minDate = minTaskDate(tasks, 'start');
  const maxDate = maxTaskDate(tasks, 'end');
  const weekCount = Math.max(1, Math.ceil((daysBetween(minDate, maxDate) + 1) / DAYS_PER_WEEK));
  const timelineStartX = options.leftPadding + options.laneHeaderWidth;
  const weeks = buildWeeks(minDate, weekCount, timelineStartX, options.weekWidth);
  const lanes = buildLanes(tasks, options);
  const bars = buildBars(tasks, lanes, minDate, dayWidth, options);
  const edges = buildEdges(tasks, bars);
  const contentHeight = lanes.reduce((max, lane) => Math.max(max, lane.y + lane.height), 0);

  return {
    weeks,
    lanes,
    bars,
    edges,
    width: timelineStartX + weekCount * options.weekWidth + options.leftPadding,
    height: contentHeight + options.leftPadding,
  };
}

function buildWeeks(
  start: Date,
  weekCount: number,
  timelineStartX: number,
  weekWidth: number,
): WeekColumn[] {
  return Array.from({ length: weekCount }, (_, index) => {
    const weekStart = addDays(start, index * DAYS_PER_WEEK);
    return {
      index,
      label: `Week ${index + 1} (${formatMonthDay(weekStart)}-${formatMonthDay(
        addDays(weekStart, DAYS_PER_WEEK - 1),
      )})`,
      start: weekStart,
      end: addDays(weekStart, DAYS_PER_WEEK - 1),
      x: timelineStartX + index * weekWidth,
      width: weekWidth,
    };
  });
}

function buildLanes(tasks: GanttTask[], options: LayoutOptions): LaneLayout[] {
  const laneNames = unique(tasks.map((task) => task.lane || DEFAULT_LANE)).sort((a, b) => {
    const aStart = laneStartTime(tasks, a);
    const bStart = laneStartTime(tasks, b);
    if (aStart !== bStart) return aStart - bStart;
    return a.localeCompare(b, 'zh-Hans-CN');
  });
  let currentY = options.topPadding;

  return laneNames.map((name) => {
    const taskIds = tasksInLane(tasks, name).map((task) => task.id);
    const height = taskIds.length * options.rowHeight;
    const lane = { name, y: currentY, height, taskIds };
    currentY += height + options.laneGap;
    return lane;
  });
}

function buildBars(
  tasks: GanttTask[],
  lanes: LaneLayout[],
  minDate: Date,
  dayWidth: number,
  options: LayoutOptions,
): TaskBar[] {
  const timelineStartX = options.leftPadding + options.laneHeaderWidth;
  const laneByName = new Map(lanes.map((lane) => [lane.name, lane]));

  return lanes.flatMap((lane) =>
    tasksInLane(tasks, lane.name).map((task, taskIndex) => {
      const taskStart = parseDate(task.start);
      const taskEnd = parseDate(task.end);
      const laneLayout = laneByName.get(task.lane || DEFAULT_LANE) ?? lane;
      return {
        task,
        x: timelineStartX + daysBetween(minDate, taskStart) * dayWidth,
        y: laneLayout.y + taskIndex * options.rowHeight + (options.rowHeight - options.barHeight) / 2,
        width: Math.max(dayWidth, (daysBetween(taskStart, taskEnd) + 1) * dayWidth),
        height: options.barHeight,
        lane: lane.name,
      };
    }),
  );
}

function buildEdges(tasks: GanttTask[], bars: TaskBar[]): DependencyEdge[] {
  const barById = new Map(bars.map((bar) => [bar.task.id, bar]));

  return tasks.flatMap((task) =>
    (task.predecessors ?? []).flatMap((predecessorId) => {
      const from = barById.get(predecessorId);
      const to = barById.get(task.id);
      if (!from || !to) return [];

      const startX = from.x + from.width;
      const startY = from.y + from.height / 2;
      const endX = to.x;
      const endY = to.y + to.height / 2;
      const midX = Math.max(startX + 18, startX + (endX - startX) / 2);

      return {
        id: `${predecessorId}->${task.id}`,
        from: predecessorId,
        to: task.id,
        path: `M ${round(startX)} ${round(startY)} L ${round(midX)} ${round(startY)} L ${round(
          midX,
        )} ${round(endY)} L ${round(endX)} ${round(endY)}`,
      };
    }),
  );
}

function tasksInLane(tasks: GanttTask[], lane: string): GanttTask[] {
  return [...tasks]
    .filter((task) => (task.lane || DEFAULT_LANE) === lane)
    .sort(compareTasksForLane);
}

function compareTasksForLane(a: GanttTask, b: GanttTask): number {
  if (a.order != null || b.order != null) {
    return (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER);
  }

  const startDiff = parseDate(a.start).getTime() - parseDate(b.start).getTime();
  if (startDiff !== 0) return startDiff;
  const endDiff = parseDate(a.end).getTime() - parseDate(b.end).getTime();
  if (endDiff !== 0) return endDiff;
  return a.name.localeCompare(b.name, 'zh-Hans-CN');
}

function laneStartTime(tasks: GanttTask[], lane: string): number {
  return Math.min(
    ...tasks
      .filter((task) => (task.lane || DEFAULT_LANE) === lane)
      .map((task) => parseDate(task.start).getTime()),
  );
}

function minTaskDate(tasks: GanttTask[], key: 'start' | 'end'): Date {
  return new Date(Math.min(...tasks.map((task) => parseDate(task[key]).getTime())));
}

function maxTaskDate(tasks: GanttTask[], key: 'start' | 'end'): Date {
  return new Date(Math.max(...tasks.map((task) => parseDate(task[key]).getTime())));
}

export function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

function daysBetween(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
}

function unique(values: string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) === index);
}

function round(value: number): number {
  return Math.round(value);
}

function formatMonthDay(date: Date): string {
  return `${date.getUTCMonth() + 1}.${String(date.getUTCDate()).padStart(2, '0')}`;
}
