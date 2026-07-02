import type { GanttTask } from './types';
import { parseDate } from './layout';

export type IssueSeverity = 'error' | 'warning';

export type ValidationIssueCode =
  | 'missing-date'
  | 'invalid-range'
  | 'unknown-predecessor'
  | 'cycle'
  | 'schedule-overlap';

export interface ValidationIssue {
  code: ValidationIssueCode;
  severity: IssueSeverity;
  taskId: string;
  relatedTaskId?: string;
  message: string;
}

export function validateTasks(tasks: GanttTask[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const taskById = new Map(tasks.map((task) => [task.id, task]));

  for (const task of tasks) {
    if (!task.start || !task.end) {
      issues.push({
        code: 'missing-date',
        severity: 'error',
        taskId: task.id,
        message: `${task.name} 缺少开始日期或结束日期`,
      });
      continue;
    }

    if (parseDate(task.end).getTime() < parseDate(task.start).getTime()) {
      issues.push({
        code: 'invalid-range',
        severity: 'error',
        taskId: task.id,
        message: `${task.name} 结束日期早于开始日期`,
      });
    }
  }

  for (const task of tasks) {
    for (const predecessorId of task.predecessors ?? []) {
      const predecessor = taskById.get(predecessorId);
      if (!predecessor) {
        issues.push({
          code: 'unknown-predecessor',
          severity: 'error',
          taskId: task.id,
          relatedTaskId: predecessorId,
          message: `${task.name} 引用了不存在的前置任务 ${predecessorId}`,
        });
        continue;
      }

      if (
        task.start &&
        predecessor.end &&
        parseDate(task.start).getTime() < parseDate(predecessor.end).getTime()
      ) {
        issues.push({
          code: 'schedule-overlap',
          severity: 'warning',
          taskId: task.id,
          relatedTaskId: predecessor.id,
          message: `${task.name} 开始日期早于前置任务 ${predecessor.name} 的结束日期`,
        });
      }
    }
  }

  const cycle = findCycle(tasks);
  if (cycle.length > 0) {
    issues.push({
      code: 'cycle',
      severity: 'error',
      taskId: cycle[0],
      relatedTaskId: cycle[1],
      message: `检测到循环依赖：${cycle.join(' -> ')}`,
    });
  }

  return issues;
}

function findCycle(tasks: GanttTask[]): string[] {
  const graph = new Map(tasks.map((task) => [task.id, task.predecessors ?? []]));
  const visiting = new Set<string>();
  const visited = new Set<string>();

  for (const task of tasks) {
    const cycle = visit(task.id, graph, visiting, visited, []);
    if (cycle.length > 0) return cycle;
  }

  return [];
}

function visit(
  taskId: string,
  graph: Map<string, string[]>,
  visiting: Set<string>,
  visited: Set<string>,
  path: string[],
): string[] {
  if (visiting.has(taskId)) {
    const cycleStart = path.indexOf(taskId);
    return [...path.slice(cycleStart), taskId];
  }

  if (visited.has(taskId)) return [];

  visiting.add(taskId);
  path.push(taskId);

  for (const predecessorId of graph.get(taskId) ?? []) {
    if (!graph.has(predecessorId)) continue;
    const cycle = visit(predecessorId, graph, visiting, visited, path);
    if (cycle.length > 0) return cycle;
  }

  visiting.delete(taskId);
  visited.add(taskId);
  path.pop();
  return [];
}
