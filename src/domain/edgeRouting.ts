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

export interface PortAssignment {
  startPort: Port;
  endPort: Port;
  startIndex: number;
  endIndex: number;
}

const BASE_MARGIN = 18;
const HORIZONTAL_STEP = 16;
const BLOCKER_MARGIN = 8;

/**
 * Builds dependency edges for the diagram.
 *
 * Pipeline:
 *   1. Create drafts from task predecessors
 *   2. Assign source/target ports
 *   3. Route each edge (L-shape with obstacle avoidance)
 *   4. Convert to DependencyEdge[]
 */
export function buildEdges(tasks: GanttTask[], bars: TaskBar[]): DependencyEdge[] {
  const drafts = createEdgeDrafts(tasks, bars);
  const ports = assignPorts(drafts);
  const layouts = routeEdges(drafts, ports, bars);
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
  const endByEdge = new Map<string, { y: number; index: number }>();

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

  // Target side: each incoming line must have its own port on the left edge.
  incomingByTarget.forEach((edges) => {
    const bar = edges[0].toBar;
    // Sort by source vertical position so ports are assigned consistently.
    edges.sort((a, b) => a.fromBar.y - b.fromBar.y);
    const ys = distributePositions(bar.y + 4, bar.y + bar.height - 4, edges.length);
    edges.forEach((edge, index) => {
      endByEdge.set(edge.id, { y: ys[index], index });
    });
  });

  const ports = new Map<string, PortAssignment>();
  drafts.forEach((draft) => {
    const startInfo = startByEdge.get(draft.id) ?? {
      y: draft.fromBar.y + draft.fromBar.height / 2,
      index: 0,
    };
    const endInfo = endByEdge.get(draft.id) ?? {
      y: draft.toBar.y + draft.toBar.height / 2,
      index: 0,
    };

    ports.set(draft.id, {
      startPort: {
        x: draft.fromBar.x + draft.fromBar.width,
        y: startInfo.y,
      },
      endPort: {
        x: draft.toBar.x,
        y: endInfo.y,
      },
      startIndex: startInfo.index,
      endIndex: endInfo.index,
    });
  });

  return ports;
}

// ---------------------------------------------------------------------------
// Stage 3: Routing
// ---------------------------------------------------------------------------

export function routeEdges(
  drafts: EdgeDraft[],
  ports: Map<string, PortAssignment>,
  bars: TaskBar[],
): EdgeLayout[] {
  return drafts.map((draft) => {
    const assignment = ports.get(draft.id) ?? {
      startPort: { x: draft.fromBar.x + draft.fromBar.width, y: draft.fromBar.y + draft.fromBar.height / 2 },
      endPort: { x: draft.toBar.x, y: draft.toBar.y + draft.toBar.height / 2 },
      startIndex: 0,
      endIndex: 0,
    };

    const { startPort, endPort } = assignment;
    const pivotX = choosePivotX(draft.fromBar, draft.toBar, startPort, endPort, assignment.startIndex, bars);

    return {
      id: draft.id,
      from: draft.from,
      to: draft.to,
      fromBar: draft.fromBar,
      toBar: draft.toBar,
      startPort,
      endPort,
      path: buildLShapedPath(startPort, endPort, pivotX),
    };
  });
}

function choosePivotX(
  fromBar: TaskBar,
  toBar: TaskBar,
  startPort: Port,
  endPort: Port,
  startIndex: number,
  bars: TaskBar[],
): number {
  const preferredPivot = startPort.x + BASE_MARGIN + startIndex * HORIZONTAL_STEP;
  const yLow = Math.min(startPort.y, endPort.y);
  const yHigh = Math.max(startPort.y, endPort.y);

  let pivotX = preferredPivot;
  for (let i = 0; i < 10; i++) {
    let pushed = false;
    for (const bar of bars) {
      if (bar.task.id === fromBar.task.id || bar.task.id === toBar.task.id) continue;
      if (bar.y + bar.height < yLow || bar.y > yHigh) continue;
      if (pivotX >= bar.x - BLOCKER_MARGIN && pivotX <= bar.x + bar.width + BLOCKER_MARGIN) {
        pivotX = Math.max(pivotX, bar.x + bar.width + BLOCKER_MARGIN);
        pushed = true;
      }
    }
    if (!pushed) break;
  }

  return Math.max(startPort.x + BASE_MARGIN, pivotX);
}

function buildLShapedPath(startPort: Port, endPort: Port, pivotX: number): string {
  return `M ${round(startPort.x)} ${round(startPort.y)} L ${round(pivotX)} ${round(
    startPort.y,
  )} L ${round(pivotX)} ${round(endPort.y)} L ${round(endPort.x)} ${round(endPort.y)}`;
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
