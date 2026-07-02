import { bitable } from '@lark-base-open/js-sdk';
import type { GanttTask } from '../domain/types';
import type { DependencyMode, FieldMapping } from './fieldMapping';
import { getMissingRequiredFields, mapRecordsToTasks, type FieldMeta, type RawRecord } from './taskMapping';

export interface BaseReadResult {
  source: 'base' | 'mock';
  tasks: GanttTask[];
  errors: string[];
}

export async function readTasksFromActiveBase(mapping: FieldMapping, dependencyMode: DependencyMode = 'field'): Promise<BaseReadResult> {
  try {
    const table = await bitable.base.getActiveTable();
    const fields = (await table.getFieldMetaList()) as FieldMeta[];
    const missingFields = getMissingRequiredFields(fields, mapping);

    if (missingFields.length > 0) {
      return {
        source: 'base',
        tasks: [],
        errors: [`当前表缺少字段：${missingFields.join('、')}`],
      };
    }

    const records = await readAllRecords(table);
    return {
      source: 'base',
      tasks: mapRecordsToTasks(records, fields, mapping, { dependencyMode }),
      errors: [],
    };
  } catch (error) {
    return {
      source: 'mock',
      tasks: [],
      errors: [`未能读取当前多维表格，已使用本地样例数据：${getErrorMessage(error)}`],
    };
  }
}

async function readAllRecords(table: { getRecords: (params: { pageSize: number; pageToken?: string }) => Promise<unknown> }) {
  const records: RawRecord[] = [];
  let pageToken: string | undefined;

  do {
    const page = (await table.getRecords({ pageSize: 200, pageToken })) as {
      records?: RawRecord[];
      pageToken?: string;
      page_token?: string;
      hasMore?: boolean;
      has_more?: boolean;
    };
    records.push(...(page.records ?? []));
    pageToken = page.pageToken ?? page.page_token;
    if (!(page.hasMore ?? page.has_more)) break;
  } while (pageToken);

  return records;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
