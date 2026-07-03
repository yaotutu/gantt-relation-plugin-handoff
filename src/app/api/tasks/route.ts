import { NextResponse } from 'next/server';
import { mockTasks } from '../../../data/mockTasks';
import { parseDashboardSourceParams } from '../../../data/sourceParams';
import { loadTasksFromLarkBase } from '../../../server/larkBaseService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);

    if (url.searchParams.get('mock') === '1') {
      return NextResponse.json({
        ok: true,
        tasks: mockTasks,
        meta: {
          recordCount: mockTasks.length,
          fieldCount: 0,
          matchedFields: [],
          missingRequiredFields: [],
          missingOptionalFields: [],
        },
        loadedAt: new Date().toISOString(),
      });
    }

    const source = parseDashboardSourceParams(url.searchParams);
    const result = await loadTasksFromLarkBase(source);

    return NextResponse.json({
      ok: true,
      tasks: result.tasks,
      meta: result.meta,
      loadedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        tasks: [],
        error: error instanceof Error ? error.message : String(error),
        loadedAt: new Date().toISOString(),
      },
      { status: 400 },
    );
  }
}
