import type { DependencyMode } from './fieldMapping';

export interface DashboardSourceParams {
  baseToken: string;
  tableId: string;
  viewId?: string;
  dependencyMode: DependencyMode;
  returnUrl?: string;
}

const dependencyModes = new Set<DependencyMode>(['field', 'inferred', 'none']);

export function parseDashboardSourceParams(params: URLSearchParams): DashboardSourceParams {
  const baseToken = params.get('base')?.trim();
  const tableId = params.get('table')?.trim();
  const viewId = params.get('view')?.trim() || undefined;
  const returnUrl = params.get('returnUrl')?.trim() || undefined;
  const dependency = params.get('dependency')?.trim() as DependencyMode | null;
  const missing = [
    ['base', baseToken],
    ['table', tableId],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(`缺少多维表格参数：${missing.join('、')}`);
  }

  return {
    baseToken: baseToken as string,
    tableId: tableId as string,
    viewId,
    dependencyMode: dependency && dependencyModes.has(dependency) ? dependency : 'none',
    returnUrl,
  };
}
