import { describe, expect, it } from 'vitest';
import { validateTasks } from './validation';
import type { GanttTask } from './types';

describe('validateTasks', () => {
  it('reports missing start or end dates', () => {
    const issues = validateTasks([
      { id: 'a', name: '缺开始', start: '', end: '2026-10-01' },
      { id: 'b', name: '缺结束', start: '2026-10-01', end: '' },
    ]);

    expect(issues).toEqual([
      {
        code: 'missing-date',
        severity: 'error',
        taskId: 'a',
        message: '缺开始 缺少开始日期或结束日期',
      },
      {
        code: 'missing-date',
        severity: 'error',
        taskId: 'b',
        message: '缺结束 缺少开始日期或结束日期',
      },
    ]);
  });

  it('reports end dates that are earlier than start dates', () => {
    const issues = validateTasks([{ id: 'a', name: '倒排', start: '2026-10-05', end: '2026-10-01' }]);

    expect(issues).toContainEqual({
      code: 'invalid-range',
      severity: 'error',
      taskId: 'a',
      message: '倒排 结束日期早于开始日期',
    });
  });

  it('reports unknown predecessor references', () => {
    const issues = validateTasks([
      { id: 'a', name: '任务 A', start: '2026-10-01', end: '2026-10-02', predecessors: ['missing'] },
    ]);

    expect(issues).toContainEqual({
      code: 'unknown-predecessor',
      severity: 'error',
      taskId: 'a',
      relatedTaskId: 'missing',
      message: '任务 A 引用了不存在的前置任务 missing',
    });
  });

  it('reports dependency cycles', () => {
    const tasks: GanttTask[] = [
      { id: 'a', name: '任务 A', start: '2026-10-01', end: '2026-10-02', predecessors: ['b'] },
      { id: 'b', name: '任务 B', start: '2026-10-03', end: '2026-10-04', predecessors: ['a'] },
    ];

    expect(validateTasks(tasks)).toContainEqual({
      code: 'cycle',
      severity: 'error',
      taskId: 'a',
      relatedTaskId: 'b',
      message: '检测到循环依赖：a -> b -> a',
    });
  });

  it('warns when a successor starts before its predecessor ends', () => {
    const issues = validateTasks([
      { id: 'a', name: '前置', start: '2026-10-01', end: '2026-10-10' },
      { id: 'b', name: '后续', start: '2026-10-05', end: '2026-10-12', predecessors: ['a'] },
    ]);

    expect(issues).toContainEqual({
      code: 'schedule-overlap',
      severity: 'warning',
      taskId: 'b',
      relatedTaskId: 'a',
      message: '后续 开始日期早于前置任务 前置 的结束日期',
    });
  });
});
