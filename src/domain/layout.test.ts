import { describe, expect, it } from 'vitest';
import { buildDiagramLayout } from './layout';
import type { GanttTask, LayoutOptions } from './types';

const options: LayoutOptions = {
  weekWidth: 140,
  laneHeaderWidth: 96,
  rowHeight: 44,
  laneGap: 18,
  barHeight: 28,
  topPadding: 48,
  leftPadding: 16,
};

const tasks: GanttTask[] = [
  {
    id: 'req',
    name: '需求梳理',
    start: '2026-09-28',
    end: '2026-10-04',
    lane: 'MCS',
    order: 10,
    type: 'requirement',
  },
  {
    id: 'dev',
    name: '开发',
    start: '2026-10-05',
    end: '2026-10-17',
    lane: 'MES',
    order: 20,
    predecessors: ['req'],
    type: 'development',
  },
  {
    id: 'test',
    name: '联调测试',
    start: '2026-10-12',
    end: '2026-10-18',
    lane: 'MES',
    order: 30,
    predecessors: ['dev'],
    type: 'test',
  },
];

describe('buildDiagramLayout', () => {
  it('creates week columns covering the full task date range', () => {
    const layout = buildDiagramLayout(tasks, options);

    expect(layout.weeks.map((week) => week.label)).toEqual([
      'Week 1 (9.28-10.04)',
      'Week 2 (10.05-10.11)',
      'Week 3 (10.12-10.18)',
    ]);
    expect(layout.weeks[0]).toMatchObject({ x: 112, width: 140 });
    expect(layout.width).toBe(112 + 3 * 140 + 16);
  });

  it('maps task dates to x coordinates and widths', () => {
    const layout = buildDiagramLayout(tasks, options);
    const req = layout.bars.find((bar) => bar.task.id === 'req');
    const dev = layout.bars.find((bar) => bar.task.id === 'dev');

    expect(req).toMatchObject({ x: 112, width: 140, height: 28 });
    expect(dev).toMatchObject({ x: 252, width: 260 });
  });

  it('orders lanes by first task appearance and tasks by explicit order', () => {
    const layout = buildDiagramLayout(tasks, options);

    expect(layout.lanes.map((lane) => lane.name)).toEqual(['MCS', 'MES']);
    expect(layout.lanes[1].taskIds).toEqual(['dev', 'test']);
    expect(layout.bars.find((bar) => bar.task.id === 'test')?.y).toBeGreaterThan(
      layout.bars.find((bar) => bar.task.id === 'dev')?.y ?? 0,
    );
  });

  it('orders lanes and unordered tasks chronologically by default', () => {
    const layout = buildDiagramLayout(
      [
        {
          id: 'late',
          name: '后期任务',
          start: '2026-09-01',
          end: '2026-09-05',
          lane: '建设',
        },
        {
          id: 'early',
          name: '启动任务',
          start: '2026-07-01',
          end: '2026-07-03',
          lane: '启动',
        },
        {
          id: 'middle-late',
          name: '方案后置',
          start: '2026-08-10',
          end: '2026-08-15',
          lane: '方案',
        },
        {
          id: 'middle-early',
          name: '方案前置',
          start: '2026-07-20',
          end: '2026-07-25',
          lane: '方案',
        },
      ],
      options,
    );

    expect(layout.lanes.map((lane) => lane.name)).toEqual(['启动', '方案', '建设']);
    expect(layout.lanes.find((lane) => lane.name === '方案')?.taskIds).toEqual([
      'middle-early',
      'middle-late',
    ]);
    expect(layout.bars.find((bar) => bar.task.id === 'early')?.y).toBeLessThan(
      layout.bars.find((bar) => bar.task.id === 'late')?.y ?? 0,
    );
  });

  it('creates orthogonal dependency paths with entry side chosen by relative position', () => {
    const layout = buildDiagramLayout(tasks, options);

    expect(layout.edges).toHaveLength(2);
    expect(layout.edges[0]).toMatchObject({ id: 'req->dev', from: 'req', to: 'dev' });
    expect(layout.edges[0].path).toMatch(/^M \d+ \d+( L \d+ \d+){2,4}$/);
  });
});
