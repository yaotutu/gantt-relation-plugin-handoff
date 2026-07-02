import { NextResponse } from 'next/server';
import { parseDashboardSourceParams } from '../../../data/sourceParams';
import { loadTasksFromLarkBase } from '../../../server/larkBaseService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const source = parseDashboardSourceParams(new URL(request.url).searchParams);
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
