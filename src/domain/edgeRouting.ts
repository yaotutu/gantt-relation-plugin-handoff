import type { DependencyEdge, GanttTask, TaskBar } from './types';

export interface EdgeDraft {
  id: string;
  from: string;
  to: string;
  fromBar: TaskBar;
  toBar: TaskBar;
}

export interface Port {
  x: number;
  y: number;
}

export interface EdgeLayout {
  id: string;
  from: string;
  to: string;
  fromBar: TaskBar;
  toBar: TaskBar;
  startPort: Port;
  endPort: Port;
  path: string;
}

export type EntrySide = 'left' | 'right' | 'top' | 'bottom';

export interface PortAssignment {
  startPort: Port;
  endPort: Port;
  startIndex: number;
  endIndex: number;
  endSide: EntrySide;
  channel?: Channel;
}

interface Channel {
  axis: 'vertical' | 'horizontal';
  position: number;
}

const BASE_MARGIN = 24;
const HORIZONTAL_STEP = 28;
const VERTICAL_STEP = 20;
const BLOCKER_MARGIN = 8;

/**
 * Builds dependency edges for the diagram.
 *
 * Pipeline:
 *   1. Create drafts from task predecessors
 *   2. Assign source/target ports
 *   3. Allocate global vertical/horizontal channels
 *   4. Route each edge through its channel
 *   5. Convert to DependencyEdge[]
 */
export function buildEdges(tasks: GanttTask[], bars: TaskBar[]): DependencyEdge[] {
  const drafts = createEdgeDrafts(tasks, bars);
  const ports = assignPorts(drafts);
  const channels = allocateChannels(drafts, ports);
  const layouts = routeEdges(drafts, ports, channels, bars);
  return layouts.map(toDependencyEdge);
}

// ---------------------------------------------------------------------------
// Stage 1: Drafts
// ---------------------------------------------------------------------------

export function createEdgeDrafts(tasks: GanttTask[], bars: TaskBar[]): EdgeDraft[] {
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

  return drafts;
}

// ---------------------------------------------------------------------------
// Stage 2: Port assignment
// ---------------------------------------------------------------------------

export function assignPorts(drafts: EdgeDraft[]): Map<string, PortAssignment> {
  const outgoingBySource = groupBy(drafts, (d) => d.from);
  const incomingByTarget = groupBy(drafts, (d) => d.to);

  const startByEdge = new Map<string, { y: number; index: number }>();
  const endByEdge = new Map<
    string,
    { y: number; x: number; index: number; side: EntrySide }
  >();

  // Source side: each outgoing line gets its own port on the right edge,
  // distributed from top to bottom by target position so lines cross less.
  outgoingBySource.forEach((edges) => {
    const bar = edges[0].fromBar;
    // Sort by target vertical position so upper targets get upper source ports.
    edges.sort((a, b) => a.toBar.y - b.toBar.y);
    const ys = distributePositions(bar.y + 4, bar.y + bar.height - 4, edges.length);
    edges.forEach((edge, index) => {
      startByEdge.set(edge.id, { y: ys[index], index });
    });
  });

  // Target side: connect each line to the closest point on the target bar's
  // perimeter. Then spread nearby connection points so lines don't stack.
  incomingByTarget.forEach((edges) => {
    const bar = edges[0].toBar;

    // Compute ideal closest point for each edge using the actual source port y.
    const ideals = edges.map((edge) => {
      const startY = startByEdge.get(edge.id)?.y ?? edge.fromBar.y + edge.fromBar.height / 2;
      return {
        edge,
        ...entryPortOnPerimeter(edge.fromBar.x + edge.fromBar.width, startY, bar),
      };
    });

    // Group by side and spread positions along each side.
    const bySide = groupBy(ideals, (i) => i.side);
    bySide.forEach((sideIdeals, side) => {
      if (side === 'left' || side === 'right') {
        sideIdeals.sort((a, b) => a.y - b.y);
        const ys = distributePositions(bar.y + 4, bar.y + bar.height - 4, sideIdeals.length);
        sideIdeals.forEach((item, index) => {
          endByEdge.set(item.edge.id, {
            x: item.x,
            y: ys[index],
            index,
            side,
          });
        });
      } else {
        sideIdeals.sort((a, b) => a.x - b.x);
        const xs = distributePositions(bar.x + 4, bar.x + bar.width - 4, sideIdeals.length);
        sideIdeals.forEach((item, index) => {
          endByEdge.set(item.edge.id, {
            x: xs[index],
            y: item.y,
            index,
            side,
          });
        });
      }
    });
  });

  const ports = new Map<string, PortAssignment>();
  drafts.forEach((draft) => {
    const startInfo = startByEdge.get(draft.id) ?? {
      y: draft.fromBar.y + draft.fromBar.height / 2,
      index: 0,
    };
    const endInfo = endByEdge.get(draft.id) ?? {
      x: draft.toBar.x,
      y: draft.toBar.y + draft.toBar.height / 2,
      index: 0,
      side: 'left',
    };

    ports.set(draft.id, {
      startPort: {
        x: draft.fromBar.x + draft.fromBar.width,
        y: startInfo.y,
      },
      endPort: {
        x: endInfo.x,
        y: endInfo.y,
      },
      startIndex: startInfo.index,
      endIndex: endInfo.index,
      endSide: endInfo.side,
    });
  });

  return ports;
}

// ---------------------------------------------------------------------------
// Stage 3: Channel allocation
// ---------------------------------------------------------------------------

interface ChannelInterval {
  id: string;
  min: number;
  max: number;
  endSide: EntrySide;
  endPort: Port;
}

function allocateChannels(
  drafts: EdgeDraft[],
  ports: Map<string, PortAssignment>,
): Map<string, Channel> {
  const channels = new Map<string, Channel>();

  // Vertical channels for left/right entries.
  const verticalIntervals: ChannelInterval[] = [];
  const horizontalIntervals: ChannelInterval[] = [];

  drafts.forEach((draft) => {
    const assignment = ports.get(draft.id);
    if (!assignment) return;
    const { startPort, endPort, endSide } = assignment;
    if (endSide === 'left' || endSide === 'right') {
      verticalIntervals.push({
        id: draft.id,
        min: Math.min(startPort.y, endPort.y),
        max: Math.max(startPort.y, endPort.y),
        endSide,
        endPort,
      });
    } else {
      horizontalIntervals.push({
        id: draft.id,
        min: Math.min(startPort.x, endPort.x),
        max: Math.max(startPort.x, endPort.x),
        endSide,
        endPort,
      });
    }
  });

  const verticalColors = colorIntervals(verticalIntervals);
  verticalIntervals.forEach((interval) => {
    const color = verticalColors.get(interval.id) ?? 0;
    const position =
      interval.endSide === 'left'
        ? interval.endPort.x - BASE_MARGIN - color * HORIZONTAL_STEP
        : interval.endPort.x + BASE_MARGIN + color * HORIZONTAL_STEP;
    channels.set(interval.id, { axis: 'vertical', position });
  });

  const horizontalColors = colorIntervals(horizontalIntervals);
  horizontalIntervals.forEach((interval) => {
    const color = horizontalColors.get(interval.id) ?? 0;
    const position =
      interval.endSide === 'top'
        ? interval.endPort.y - BASE_MARGIN - color * VERTICAL_STEP
        : interval.endPort.y + BASE_MARGIN + color * VERTICAL_STEP;
    channels.set(interval.id, { axis: 'horizontal', position });
  });

  return channels;
}

function colorIntervals(intervals: ChannelInterval[]): Map<string, number> {
  const sorted = [...intervals].sort((a, b) => a.min - b.min);
  const colors = new Map<string, number>();
  const active: Array<ChannelInterval & { color: number }> = [];

  sorted.forEach((interval) => {
    // Remove intervals that no longer overlap with the current one.
    for (let i = active.length - 1; i >= 0; i--) {
      if (active[i].max <= interval.min) {
        active.splice(i, 1);
      }
    }

    const usedColors = new Set(active.map((a) => a.color));
    let color = 0;
    while (usedColors.has(color)) color++;

    colors.set(interval.id, color);
    active.push({ ...interval, color });
  });

  return colors;
}

// ---------------------------------------------------------------------------
// Stage 4: Routing
// ---------------------------------------------------------------------------

export function routeEdges(
  drafts: EdgeDraft[],
  ports: Map<string, PortAssignment>,
  channels: Map<string, Channel>,
  bars: TaskBar[],
): EdgeLayout[] {
  return drafts.map((draft) => {
    const assignment = ports.get(draft.id) ?? {
      startPort: { x: draft.fromBar.x + draft.fromBar.width, y: draft.fromBar.y + draft.fromBar.height / 2 },
      endPort: { x: draft.toBar.x, y: draft.toBar.y + draft.toBar.height / 2 },
      startIndex: 0,
      endIndex: 0,
      endSide: 'left' as EntrySide,
    };
    const channel = channels.get(draft.id);

    return {
      id: draft.id,
      from: draft.from,
      to: draft.to,
      fromBar: draft.fromBar,
      toBar: draft.toBar,
      startPort: assignment.startPort,
      endPort: assignment.endPort,
      path: buildOrthogonalPath(assignment, channel, draft.fromBar, draft.toBar),
    };
  });
}

function buildOrthogonalPath(
  assignment: PortAssignment,
  channel: Channel | undefined,
  fromBar: TaskBar,
  toBar: TaskBar,
): string {
  const start = assignment.startPort;
  const end = assignment.endPort;

  if (!channel) {
    return `M ${round(start.x)} ${round(start.y)} L ${round(end.x)} ${round(end.y)}`;
  }

  if (channel.axis === 'vertical') {
    // If the target-side channel would force the first segment to go left
    // (target is to the left of the source), route around the source bar:
    // right -> vertical outside the source -> horizontal to target -> vertical to port.
    if (channel.position <= start.x) {
      const rightX =
        fromBar.x + fromBar.width + BASE_MARGIN + assignment.startIndex * HORIZONTAL_STEP;
      const detourY =
        end.y <= fromBar.y
          ? fromBar.y - BASE_MARGIN
          : fromBar.y + fromBar.height + BASE_MARGIN;
      return (
        `M ${round(start.x)} ${round(start.y)} ` +
        `L ${round(rightX)} ${round(start.y)} ` +
        `L ${round(rightX)} ${round(detourY)} ` +
        `L ${round(end.x)} ${round(detourY)} ` +
        `L ${round(end.x)} ${round(end.y)}`
      );
    }

    // Left/right entry: one shared vertical channel, then straight into target.
    return (
      `M ${round(start.x)} ${round(start.y)} ` +
      `L ${round(channel.position)} ${round(start.y)} ` +
      `L ${round(channel.position)} ${round(end.y)} ` +
      `L ${round(end.x)} ${round(end.y)}`
    );
  }

  // Horizontal channel for top/bottom entry.
  // Always leave the source bar to the right, then run vertically on a line
  // that is safely to the right of both the source and target bars.
  const safeX =
    toBar.x + toBar.width + BASE_MARGIN + assignment.startIndex * HORIZONTAL_STEP;

  return (
    `M ${round(start.x)} ${round(start.y)} ` +
    `L ${round(safeX)} ${round(start.y)} ` +
    `L ${round(safeX)} ${round(channel.position)} ` +
    `L ${round(end.x)} ${round(channel.position)} ` +
    `L ${round(end.x)} ${round(end.y)}`
  );
}

function entryPortOnPerimeter(
  sourceX: number,
  sourceY: number,
  bar: TaskBar,
): { x: number; y: number; side: EntrySide } {
  const toTop = bar.y;
  const toBottom = bar.y + bar.height;
  const toLeft = bar.x;
  const toRight = bar.x + bar.width;

  // Only use top/bottom entry when the source is roughly vertically aligned
  // with the target. Otherwise left/right keeps lines in vertical channels
  // and avoids long horizontal segments cutting through unrelated bars.
  const verticallyAligned = sourceX >= toLeft && sourceX <= toRight;

  let side: EntrySide;
  if (sourceY <= toTop && verticallyAligned) side = 'top';
  else if (sourceY >= toBottom && verticallyAligned) side = 'bottom';
  else if (sourceX <= toLeft) side = 'left';
  else side = 'right';

  if (side === 'left') return { x: bar.x, y: clamp(sourceY, toTop, toBottom), side };
  if (side === 'right') return { x: bar.x + bar.width, y: clamp(sourceY, toTop, toBottom), side };
  if (side === 'top') return { x: clamp(sourceX, bar.x, bar.x + bar.width), y: toTop, side };
  return { x: clamp(sourceX, bar.x, bar.x + bar.width), y: toBottom, side };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}



function toDependencyEdge(layout: EdgeLayout): DependencyEdge {
  return {
    id: layout.id,
    from: layout.from,
    to: layout.to,
    path: layout.path,
  };
}

// ---------------------------------------------------------------------------
// Shared utilities
// ---------------------------------------------------------------------------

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

function round(value: number): number {
  return Math.round(value);
}
