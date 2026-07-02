import { describe, expect, it } from 'vitest';
import { parseDashboardSourceParams } from './sourceParams';

describe('parseDashboardSourceParams', () => {
  it('extracts base table view and dependency mode from URL search params', () => {
    const params = parseDashboardSourceParams(
      new URLSearchParams({
        base: 'Hk0bbv69daOwKPsMthlcizaAnEd',
        table: 'tbloNvnFFy2KLqAX',
        view: 'vewPQ82A4Y',
        dependency: 'none',
        returnUrl: 'https://gnsz-tope3d.feishu.cn/base/Hk0bbv69daOwKPsMthlcizaAnEd',
      }),
    );

    expect(params).toEqual({
      baseToken: 'Hk0bbv69daOwKPsMthlcizaAnEd',
      tableId: 'tbloNvnFFy2KLqAX',
      viewId: 'vewPQ82A4Y',
      dependencyMode: 'none',
      returnUrl: 'https://gnsz-tope3d.feishu.cn/base/Hk0bbv69daOwKPsMthlcizaAnEd',
    });
  });

  it('defaults dependency mode to none and ignores invalid dependency values', () => {
    const params = parseDashboardSourceParams(
      new URLSearchParams({
        base: 'base-1',
        table: 'table-1',
        dependency: 'invalid',
      }),
    );

    expect(params).toEqual({
      baseToken: 'base-1',
      tableId: 'table-1',
      viewId: undefined,
      dependencyMode: 'none',
      returnUrl: undefined,
    });
  });

  it('returns an error when required source identifiers are missing', () => {
    expect(() => parseDashboardSourceParams(new URLSearchParams({ base: 'base-1' }))).toThrow(
      '缺少多维表格参数：table',
    );
  });
});
