import { describe, expect, it } from 'vitest';
import { mapCliRecordListToRawRecords } from './larkCliRecords';

describe('mapCliRecordListToRawRecords', () => {
  it('converts lark-cli record-list matrix output into field meta and raw records', () => {
    const result = mapCliRecordListToRawRecords({
      ok: true,
      data: {
        data: [
          [['项目启动阶段'], '项目启动会', '2026-07-09 00:00:00', '2026-07-10 00:00:00', null, null],
          [['解决方案设计阶段'], '研发业务调研', '2026-07-13 00:00:00', '2026-07-22 00:00:00', null, '进行中'],
        ],
        field_id_list: ['fldStage', 'fldName', 'fldStart', 'fldEnd', 'fldOwner', 'fldStatus'],
        fields: ['所属阶段', '任务名称', '开始时间', '计划完成时间', '负责人', '当前状态'],
        record_id_list: ['recKickoff', 'recResearch'],
      },
    });

    expect(result.fields).toEqual([
      { id: 'fldStage', name: '所属阶段' },
      { id: 'fldName', name: '任务名称' },
      { id: 'fldStart', name: '开始时间' },
      { id: 'fldEnd', name: '计划完成时间' },
      { id: 'fldOwner', name: '负责人' },
      { id: 'fldStatus', name: '当前状态' },
    ]);
    expect(result.records).toEqual([
      {
        recordId: 'recKickoff',
        fields: {
          fldStage: ['项目启动阶段'],
          fldName: '项目启动会',
          fldStart: '2026-07-09 00:00:00',
          fldEnd: '2026-07-10 00:00:00',
          fldOwner: null,
          fldStatus: null,
        },
      },
      {
        recordId: 'recResearch',
        fields: {
          fldStage: ['解决方案设计阶段'],
          fldName: '研发业务调研',
          fldStart: '2026-07-13 00:00:00',
          fldEnd: '2026-07-22 00:00:00',
          fldOwner: null,
          fldStatus: '进行中',
        },
      },
    ]);
  });
});
