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

interface EdgeDraft {
  id: string;
  from: string;
  to: string;
  fromBar: TaskBar;
  toBar: TaskBar;
}

function buildEdges(tasks: GanttTask[], bars: TaskBar[]): DependencyEdge[] {
  const barById = new Map(bars.map((bar) => [bar.task.id, bar]));

  const drafts: EdgeDraft[] = [];
  tasks.forEach((task) => {
    (task.predecessors ?? []).forEach((predecessorId) => {
      const from = barById.get(predecessorId);
      const to = barById.get(task.id);
      if (!from || !to) return;
      drafts.push({
        id: `${predecessorId}->${task.id}`,
        from: predecessorId,
        to: task.id,
        fromBar: from,
        toBar: to,
      });
    });
  });

  const outgoingBySource = groupBy(drafts, (d) => d.from);
  const incomingByTarget = groupBy(drafts, (d) => d.to);

  const startByEdge = new Map<string, { y: number; index: number }>();
  const endByEdge = new Map<string, { y: number; index: number }>();

  // Source side stays tidy: all outgoing lines start from the bar center and
  // share a short horizontal trunk before diverging at their own pivot x.
  outgoingBySource.forEach((edges) => {
    const bar = edges[0].fromBar;
    const centerY = bar.y + bar.height / 2;
    // Sort by target vertical position so upper targets turn earlier.
    edges.sort((a, b) => a.toBar.y - b.toBar.y);
    edges.forEach((edge, index) => {
      startByEdge.set(edge.id, { y: centerY, index });
    });
  });

  // Target side must be independent: each incoming line gets its own port on
  // the left edge of the target bar, distributed from top to bottom.
  incomingByTarget.forEach((edges) => {
    const bar = edges[0].toBar;
    // Sort by source vertical position so ports are assigned consistently.
    edges.sort((a, b) => a.fromBar.y - b.fromBar.y);
    const ys = distributePositions(bar.y + 4, bar.y + bar.height - 4, edges.length);
    edges.forEach((edge, index) => {
      endByEdge.set(edge.id, { y: ys[index], index });
    });
  });

  const baseMargin = 18;
  const horizontalStep = 16;
  const blockerMargin = 8;

  return drafts.map((draft) => {
    const { fromBar, toBar } = draft;
    const startX = fromBar.x + fromBar.width;
    const startInfo = startByEdge.get(draft.id) ?? { y: fromBar.y + fromBar.height / 2, index: 0 };
    const endX = toBar.x;
    const endInfo = endByEdge.get(draft.id) ?? { y: toBar.y + toBar.height / 2, index: 0 };

    const preferredPivot = startX + baseMargin + startInfo.index * horizontalStep;
    const yLow = Math.min(startInfo.y, endInfo.y);
    const yHigh = Math.max(startInfo.y, endInfo.y);

    // Push the vertical segment to the right until it no longer passes through
    // any intermediate task bar between the source and target rows.
    let pivotX = preferredPivot;
    for (let i = 0; i < 10; i++) {
      let pushed = false;
      for (const bar of bars) {
        if (bar.task.id === fromBar.task.id || bar.task.id === toBar.task.id) continue;
        if (bar.y + bar.height < yLow || bar.y > yHigh) continue;
        if (pivotX >= bar.x - blockerMargin && pivotX <= bar.x + bar.width + blockerMargin) {
          pivotX = Math.max(pivotX, bar.x + bar.width + blockerMargin);
          pushed = true;
        }
      }
      if (!pushed) break;
    }

    pivotX = Math.max(startX + baseMargin, pivotX);

    return {
      id: draft.id,
      from: draft.from,
      to: draft.to,
      path: `M ${round(startX)} ${round(startInfo.y)} L ${round(pivotX)} ${round(
        startInfo.y,
      )} L ${round(pivotX)} ${round(endInfo.y)} L ${round(endX)} ${round(endInfo.y)}`,
    };
  });
}

/**
 * Distribute n positions evenly between [min, max].
 */
function distributePositions(min: number, max: number, count: number): number[] {
  if (count <= 1) return [(min + max) / 2];
  const step = (max - min) / (count - 1);
  return Array.from({ length: count }, (_, i) => min + i * step);
}

function groupBy<T, K>(items: T[], keyFn: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  items.forEach((item) => {
    const key = keyFn(item);
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  });
  return map;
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
