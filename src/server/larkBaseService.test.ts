import { describe, expect, it } from 'vitest';
import { loadTasksFromLarkBase } from './larkBaseService';

describe('loadTasksFromLarkBase', () => {
  it('reads records with lark-cli and maps them to gantt tasks', async () => {
    const calls: Array<{ file: string; args: string[] }> = [];
    const result = await loadTasksFromLarkBase(
      {
        baseToken: 'base-1',
        tableId: 'table-1',
        viewId: 'view-1',
        dependencyMode: 'none',
      },
      async (file, args) => {
        calls.push({ file, args });
        return JSON.stringify({
          ok: true,
          data: {
            data: [[['项目启动阶段'], '项目启动会', '2026-07-09 00:00:00', '2026-07-10 00:00:00', null, '进行中']],
            field_id_list: ['fldStage', 'fldName', 'fldStart', 'fldEnd', 'fldOwner', 'fldStatus'],
            fields: ['所属阶段', '任务名称', '开始时间', '计划完成时间', '负责人', '当前状态'],
            record_id_list: ['recKickoff'],
          },
        });
      },
    );

    expect(calls).toHaveLength(1);
    expect(calls[0].file).toBe('lark-cli');
    expect(calls[0].args).toEqual([
      'base',
      '+record-list',
      '--base-token',
      'base-1',
      '--table-id',
      'table-1',
      '--view-id',
      'view-1',
      '--field-id',
      '所属阶段',
      '--field-id',
      '任务名称',
      '--field-id',
      '开始时间',
      '--field-id',
      '计划完成时间',
      '--field-id',
      '负责人',
      '--field-id',
      '当前状态',
      '--limit',
      '200',
      '--as',
      'user',
      '--format',
      'json',
    ]);
    expect(result.tasks).toEqual([
      {
        id: 'recKickoff',
        name: '项目启动会',
        start: '2026-07-09',
        end: '2026-07-10',
        predecessors: [],
        owner: '',
        lane: '项目启动阶段',
        order: undefined,
        type: undefined,
        status: 'in-progress',
        progress: undefined,
      },
    ]);
    expect(result.meta).toEqual({
      recordCount: 1,
      fieldCount: 6,
      matchedFields: ['任务名称', '开始时间', '计划完成时间', '负责人', '当前状态'],
      missingRequiredFields: [],
      missingOptionalFields: ['任务ID', '前置任务', '排版行', '图中排序', '颜色分类', '进度'],
    });
  });
});
