import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { realBaseFieldMapping, type DependencyMode } from '../data/fieldMapping';
import { getMissingRequiredFields, mapRecordsToTasks } from '../data/taskMapping';
import type { GanttTask } from '../domain/types';
import { mapCliRecordListToRawRecords, type CliRecordListResponse } from './larkCliRecords';

const execFileAsync = promisify(execFile);

export interface LarkBaseSource {
  baseToken: string;
  tableId: string;
  viewId?: string;
  dependencyMode: DependencyMode;
}

export interface LarkBaseTaskResult {
  tasks: GanttTask[];
  meta: {
    recordCount: number;
    fieldCount: number;
    matchedFields: string[];
    missingRequiredFields: string[];
    missingOptionalFields: string[];
  };
}

type CommandRunner = (file: string, args: string[]) => Promise<string>;

const selectedFields = ['所属阶段', '任务名称', '开始时间', '计划完成时间', '负责人', '当前状态'];

export async function loadTasksFromLarkBase(source: LarkBaseSource, runner: CommandRunner = runCommand): Promise<LarkBaseTaskResult> {
  const output = await runner('lark-cli', buildRecordListArgs(source));
  const records = mapCliRecordListToRawRecords(JSON.parse(output) as CliRecordListResponse);
  const tasks = mapRecordsToTasks(records.records, records.fields, realBaseFieldMapping, {
    dependencyMode: source.dependencyMode,
  });

  return {
    tasks,
    meta: buildMeta(records, tasks.length),
  };
}

function buildRecordListArgs(source: LarkBaseSource): string[] {
  const args = [
    'base',
    '+record-list',
    '--base-token',
    source.baseToken,
    '--table-id',
    source.tableId,
  ];

  if (source.viewId) {
    args.push('--view-id', source.viewId);
  }

  for (const field of selectedFields) {
    args.push('--field-id', field);
  }

  args.push('--limit', '200', '--as', 'user', '--format', 'json');
  return args;
}

async function runCommand(file: string, args: string[]): Promise<string> {
  const { stdout } = await execFileAsync(file, args, {
    env: {
      ...process.env,
      LARKSUITE_CLI_NO_UPDATE_NOTIFIER: '1',
      LARKSUITE_CLI_NO_SKILLS_NOTIFIER: '1',
    },
    maxBuffer: 1024 * 1024 * 10,
  });
  return stdout;
}

function buildMeta(records: ReturnType<typeof mapCliRecordListToRawRecords>, recordCount: number): LarkBaseTaskResult['meta'] {
  const fieldNames = new Set(records.fields.map((field) => field.name));
  const desiredFields = Object.values(realBaseFieldMapping).filter(Boolean);
  const missingRequiredFields = getMissingRequiredFields(records.fields, realBaseFieldMapping);
  const matchedFields = desiredFields.filter((name) => fieldNames.has(name));
  const missingOptionalFields = desiredFields.filter((name) => !fieldNames.has(name) && !missingRequiredFields.includes(name));

  return {
    recordCount,
    fieldCount: records.fields.length,
    matchedFields,
    missingRequiredFields,
    missingOptionalFields,
  };
}
