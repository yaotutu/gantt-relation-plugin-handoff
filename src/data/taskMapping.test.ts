import { describe, expect, it } from 'vitest';
import { mapRecordsToTasks } from './taskMapping';
import { realBaseFieldMapping } from './fieldMapping';

const fields = [
  { id: 'stage', name: '所属阶段' },
  { id: 'name', name: '任务名称' },
  { id: 'start', name: '开始时间' },
  { id: 'end', name: '计划完成时间' },
  { id: 'owner', name: '负责人' },
  { id: 'status', name: '当前状态' },
];

describe('mapRecordsToTasks', () => {
  it('maps real Base fields without requiring a predecessor field', () => {
    const tasks = mapRecordsToTasks(
      [
        {
          recordId: 'rec1',
          fields: {
            stage: ['解决方案设计阶段'],
            name: '核心ERP-财务模块解决方案设计',
            start: '2026-08-05 00:00:00',
            end: '2026-08-15 00:00:00',
            owner: [{ name: '张三' }],
            status: ['进行中'],
          },
        },
      ],
      fields,
      realBaseFieldMapping,
    );

    expect(tasks).toEqual([
      expect.objectContaining({
        id: 'rec1',
        name: '核心ERP-财务模块解决方案设计',
        start: '2026-08-05',
        end: '2026-08-15',
        owner: '张三',
        lane: '解决方案设计阶段',
        status: 'in-progress',
        predecessors: [],
      }),
    ]);
  });

  it('infers representative dependencies when enabled and no predecessor field exists', () => {
    const tasks = mapRecordsToTasks(
      [
        {
          recordId: 'research',
          fields: {
            stage: ['解决方案设计阶段'],
            name: 'ERP业务场景调研（含财务、供应链、生产、成本、费控等）',
            start: '2026-07-27 00:00:00',
            end: '2026-07-31 00:00:00',
          },
        },
        {
          recordId: 'design',
          fields: {
            stage: ['解决方案设计阶段'],
            name: '核心ERP-财务模块解决方案设计',
            start: '2026-08-05 00:00:00',
            end: '2026-08-15 00:00:00',
          },
        },
        {
          recordId: 'review',
          fields: {
            stage: ['解决方案设计阶段'],
            name: '解决方案评审、优化、确认',
            start: '2026-08-25 00:00:00',
            end: '2026-08-30 00:00:00',
          },
        },
        {
          recordId: 'build',
          fields: {
            stage: ['系统建设阶段'],
            name: '财务模块系统配置与实现',
            start: '2026-09-01 00:00:00',
            end: '2026-09-15 00:00:00',
          },
        },
      ],
      fields,
      realBaseFieldMapping,
      { dependencyMode: 'inferred' },
    );

    expect(tasks.find((task) => task.id === 'design')?.predecessors).toEqual(['research']);
    expect(tasks.find((task) => task.id === 'review')?.predecessors).toEqual(['design']);
    expect(tasks.find((task) => task.id === 'build')?.predecessors).toEqual(['review']);
  });
});
