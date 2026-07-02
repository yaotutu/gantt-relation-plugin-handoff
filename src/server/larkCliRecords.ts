import type { FieldMeta, RawRecord } from '../data/taskMapping';

export interface CliRecordListResponse {
  ok?: boolean;
  data?: {
    data?: unknown[][];
    field_id_list?: string[];
    fields?: string[];
    record_id_list?: string[];
  };
}

export interface RawRecordSet {
  fields: FieldMeta[];
  records: RawRecord[];
}

export function mapCliRecordListToRawRecords(response: CliRecordListResponse): RawRecordSet {
  const payload = response.data ?? {};
  const fieldIds = payload.field_id_list ?? [];
  const fieldNames = payload.fields ?? [];
  const rows = payload.data ?? [];
  const recordIds = payload.record_id_list ?? [];
  const fields = fieldNames.map((name, index) => ({
    id: fieldIds[index] ?? name,
    name,
  }));

  const records = rows.map((row, rowIndex) => {
    const recordFields: Record<string, unknown> = {};
    fields.forEach((field, fieldIndex) => {
      recordFields[field.id] = row[fieldIndex] ?? null;
    });

    return {
      recordId: recordIds[rowIndex] ?? `record-${rowIndex + 1}`,
      fields: recordFields,
    };
  });

  return { fields, records };
}
