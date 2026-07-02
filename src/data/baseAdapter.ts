import { bitable } from '@lark-base-open/js-sdk';
import type { GanttTask, TaskStatus, TaskType } from '../domain/types';
import type { FieldMapping } from './fieldMapping';

interface FieldMeta {
  id: string;
  name: string;
}

interface RawRecord {
  recordId?: string;
  id?: string;
  fields?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface BaseReadResult {
  source: 'base' | 'mock';
  tasks: GanttTask[];
  errors: string[];
}

export async function readTasksFromActiveBase(mapping: FieldMapping): Promise<BaseReadResult> {
  try {
    const table = await bitable.base.getActiveTable();
    const fields = (await table.getFieldMetaList()) as FieldMeta[];
    const fieldByName = new Map(fields.map((field) => [field.name, field.id]));
    const missingFields = requiredFieldNames(mapping).filter((name) => !fieldByName.has(name));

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
      tasks: records.map((record, index) => mapRecord(record, fieldByName, mapping, index)),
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

function requiredFieldNames(mapping: FieldMapping): string[] {
  return [mapping.name, mapping.start, mapping.end];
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

function mapRecord(record: RawRecord, fieldByName: Map<string, string>, mapping: FieldMapping, index: number): GanttTask {
  const fields = record.fields ?? {};
  const value = (name: string) => fields[fieldByName.get(name) ?? name];
  const name = normalizeText(value(mapping.name)) || `未命名任务 ${index + 1}`;

  return {
    id: normalizeText(value(mapping.id)) || record.recordId || record.id || `record-${index + 1}`,
    name,
    start: normalizeDate(value(mapping.start)),
    end: normalizeDate(value(mapping.end)),
    predecessors: normalizeLinkedIds(value(mapping.predecessors)),
    owner: normalizeText(value(mapping.owner)),
    lane: normalizeText(value(mapping.lane)),
    order: normalizeNumber(value(mapping.order)),
    type: normalizeTaskType(value(mapping.type)),
    status: normalizeStatus(value(mapping.status)),
    progress: normalizeNumber(value(mapping.progress)),
  };
}

function normalizeText(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(normalizeText).filter(Boolean).join('、');
  if (typeof value === 'object') {
    const object = value as Record<string, unknown>;
    return normalizeText(object.text ?? object.name ?? object.en_name ?? object.value);
  }
  return '';
}

function normalizeDate(value: unknown): string {
  if (typeof value === 'number') return new Date(value).toISOString().slice(0, 10);
  const text = normalizeText(value);
  if (!text) return '';
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? text.slice(0, 10) : date.toISOString().slice(0, 10);
}

function normalizeNumber(value: unknown): number | undefined {
  if (typeof value === 'number') return value;
  const parsed = Number(normalizeText(value));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeLinkedIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => normalizeText((item as Record<string, unknown>).recordId ?? item)).filter(Boolean);
}

function normalizeTaskType(value: unknown): TaskType | undefined {
  const text = normalizeText(value);
  if (text.includes('开发')) return 'development';
  if (text.includes('联调')) return 'integration';
  if (text.includes('测试')) return 'test';
  if (text.includes('上线') || text.includes('发布')) return 'release';
  if (text.includes('需求') || text.includes('评审')) return 'requirement';
  return undefined;
}

function normalizeStatus(value: unknown): TaskStatus | undefined {
  const text = normalizeText(value);
  if (text.includes('完成')) return 'done';
  if (text.includes('延期')) return 'delayed';
  if (text.includes('进行')) return 'in-progress';
  if (text.includes('未开始')) return 'not-started';
  return undefined;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
