import type { GanttTask } from '../domain/types';

export interface SvarTask {
  id: string;
  text: string;
  start: Date;
  end: Date;
  progress: number;
  type: 'task' | 'milestone';
  [key: string]: unknown;
}

export interface SvarLink {
  id: string;
  source: string;
  target: string;
  type: 'e2s' | 's2s' | 'e2e' | 's2e';
}

export interface FrappeTask {
  id: string;
  name: string;
  start: string;
  end: string;
  progress: number;
  dependencies: string;
  custom_class?: string;
}

function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function adaptTasksToSvar(tasks: GanttTask[]): { tasks: SvarTask[]; links: SvarLink[] } {
  const svarTasks: SvarTask[] = tasks.map((task) => ({
    id: task.id,
    text: task.name,
    start: parseLocalDate(task.start),
    end: parseLocalDate(task.end),
    progress: task.progress ?? 0,
    type: 'task',
    owner: task.owner,
    taskType: task.type,
    status: task.status,
  }));

  const links: SvarLink[] = [];
  tasks.forEach((task) => {
    task.predecessors?.forEach((predecessorId, index) => {
      links.push({
        id: `${predecessorId}-${task.id}-${index}`,
        source: predecessorId,
        target: task.id,
        type: 'e2s',
      });
    });
  });

  return { tasks: svarTasks, links };
}

export function adaptTasksToFrappe(tasks: GanttTask[]): FrappeTask[] {
  return tasks.map((task) => {
    const dependencies = (task.predecessors ?? []).join(', ');
    return {
      id: task.id,
      name: task.name,
      start: task.start,
      end: task.end,
      progress: task.progress ?? 0,
      dependencies,
      custom_class: task.type ? `gantt-task-type-${task.type}` : undefined,
    };
  });
}
