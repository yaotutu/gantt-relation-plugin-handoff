import type { GanttTask, TaskStatus, TaskType } from '../domain/types';
import type { DependencyMode, FieldMapping } from './fieldMapping';

export interface FieldMeta {
  id: string;
  name: string;
}

export interface RawRecord {
  recordId?: string;
  id?: string;
  fields?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface TaskMappingOptions {
  dependencyMode?: DependencyMode;
}

export function mapRecordsToTasks(
  records: RawRecord[],
  fields: FieldMeta[],
  mapping: FieldMapping,
  options: TaskMappingOptions = {},
): GanttTask[] {
  const fieldByName = new Map(fields.map((field) => [field.name, field.id]));
  const tasks = records.map((record, index) => mapRecord(record, fieldByName, mapping, index));

  if (options.dependencyMode === 'inferred') {
    return inferDependencies(tasks);
  }

  if (options.dependencyMode === 'none') {
    return tasks.map((task) => ({ ...task, predecessors: [] }));
  }

  return tasks;
}

export function getMissingRequiredFields(fields: FieldMeta[], mapping: FieldMapping): string[] {
  const fieldNames = new Set(fields.map((field) => field.name));
  return [mapping.name, mapping.start, mapping.end].filter((name) => !fieldNames.has(name));
}

function mapRecord(record: RawRecord, fieldByName: Map<string, string>, mapping: FieldMapping, index: number): GanttTask {
  const fields = record.fields ?? {};
  const value = (name: string) => fields[fieldByName.get(name) ?? name];
  const name = normalizeText(value(mapping.name)) || `未命名任务 ${index + 1}`;
  const lane = normalizeText(value(mapping.lane)) || normalizeText(value('所属阶段'));
  const inferredType = normalizeTaskType(value(mapping.type)) ?? normalizeTaskType(name);

  return {
    id: normalizeText(value(mapping.id)) || record.recordId || record.id || `record-${index + 1}`,
    name,
    start: normalizeDate(value(mapping.start)),
    end: normalizeDate(value(mapping.end)),
    predecessors: normalizeLinkedIds(value(mapping.predecessors)),
    owner: normalizeText(value(mapping.owner)),
    lane,
    order: normalizeNumber(value(mapping.order)),
    type: inferredType,
    status: normalizeStatus(value(mapping.status)),
    progress: normalizeNumber(value(mapping.progress)),
  };
}

function inferDependencies(tasks: GanttTask[]): GanttTask[] {
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const byName = (pattern: RegExp) => tasks.find((task) => pattern.test(task.name));
  const idOf = (pattern: RegExp) => byName(pattern)?.id;

  const kickoff = idOf(/启动会/);
  const erpResearch = idOf(/ERP业务场景调研/);
  const dataResearch = idOf(/数据与平台类业务调研/);
  const productionResearch = idOf(/需求调研-生产/);
  const salesResearch = idOf(/营销业务调研/);
  const rdResearch = idOf(/研发业务调研/);
  const review = idOf(/解决方案评审/);
  const integration = idOf(/单元测试|集成测试/);
  const uat = idOf(/UAT|用户接受测试/);

  const withDependencies = tasks.map((task) => {
    const inferred = new Set<string>(task.predecessors ?? []);
    addIfValid(inferred, taskById, inferForTask(task, { kickoff, erpResearch, dataResearch, productionResearch, salesResearch, rdResearch, review, integration, uat }));
    if (/解决方案评审/.test(task.name)) {
      for (const designTask of tasks.filter((item) => /解决方案设计/.test(item.name))) {
        inferred.add(designTask.id);
      }
    }
    return { ...task, predecessors: [...inferred] };
  });

  return withDependencies;
}

function inferForTask(
  task: GanttTask,
  anchors: Record<string, string | undefined>,
): string[] {
  if (/解决方案设计/.test(task.name)) {
    if (/营销云/.test(task.name)) return compact([anchors.salesResearch]);
    if (/生产制造/.test(task.name)) return compact([anchors.productionResearch]);
    if (/PaaS|数据分析|看板/.test(task.name)) return compact([anchors.dataResearch]);
    if (/研发管理/.test(task.name)) return compact([anchors.rdResearch]);
    if (/ERP|财务|供应链|成本/.test(task.name)) return compact([anchors.erpResearch]);
  }

  if (/解决方案评审/.test(task.name)) {
    return task.id === anchors.review ? [] : compact([anchors.erpResearch, anchors.dataResearch]);
  }

  if (/配置与实现|搭建|扩展开发|集成实施/.test(task.name)) {
    return compact([anchors.review]);
  }

  if (/单元测试|集成测试/.test(task.name)) {
    return task.id === anchors.integration ? compact([anchors.review]) : compact([anchors.integration]);
  }

  if (/UAT|用户接受测试|最终用户培训|关键用户培训/.test(task.name)) {
    return compact([anchors.integration]);
  }

  if (/上线|切换|数据准备/.test(task.name)) {
    return compact([anchors.uat, anchors.integration]);
  }

  if (/运行评估|应用固化|总结报告|交付/.test(task.name)) {
    return compact([anchors.uat]);
  }

  if (/业务调研|环境部署/.test(task.name)) {
    return compact([anchors.kickoff]);
  }

  return [];
}

function addIfValid(target: Set<string>, taskById: Map<string, GanttTask>, ids: string[]) {
  for (const id of ids) {
    if (taskById.has(id)) target.add(id);
  }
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
  const dateMatch = text.match(/^(\d{4})[-/](\d{2})[-/](\d{2})/);
  if (dateMatch) return `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? text.slice(0, 10) : date.toISOString().slice(0, 10);
}

function normalizeNumber(value: unknown): number | undefined {
  if (typeof value === 'number') return value;
  const text = normalizeText(value);
  if (!text) return undefined;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeLinkedIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => normalizeText((item as Record<string, unknown>).recordId ?? item)).filter(Boolean);
}

function normalizeTaskType(value: unknown): TaskType | undefined {
  const text = normalizeText(value);
  if (text.includes('开发') || text.includes('配置') || text.includes('实现') || text.includes('搭建')) return 'development';
  if (text.includes('联调')) return 'integration';
  if (text.includes('测试')) return 'test';
  if (text.includes('上线') || text.includes('发布') || text.includes('评审') || text.includes('确认')) return 'release';
  if (text.includes('需求') || text.includes('调研') || text.includes('方案') || text.includes('培训')) return 'requirement';
  return undefined;
}

function normalizeStatus(value: unknown): TaskStatus | undefined {
  const text = normalizeText(value);
  if (text.includes('完成')) return 'done';
  if (text.includes('延期')) return 'delayed';
  if (text.includes('进行')) return 'in-progress';
  if (text.includes('未启动') || text.includes('未开始')) return 'not-started';
  return undefined;
}

function compact(values: Array<string | undefined>): string[] {
  return values.filter((value): value is string => Boolean(value));
}
