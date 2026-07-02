import { DashboardClient } from '../components/DashboardClient';
import { parseDashboardSourceParams } from '../data/sourceParams';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function Page({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  const urlParams = toUrlSearchParams(resolvedParams);

  try {
    const source = parseDashboardSourceParams(urlParams);

    return (
      <DashboardClient
        initialResult={{
          ok: true,
          tasks: [],
          loadedAt: new Date().toISOString(),
        }}
        source={source}
      />
    );
  } catch (error) {
    return (
      <DashboardClient
        initialResult={{
          ok: false,
          tasks: [],
          error: error instanceof Error ? error.message : String(error),
          loadedAt: new Date().toISOString(),
        }}
      />
    );
  }
}

function toUrlSearchParams(params: Record<string, string | string[] | undefined>): URLSearchParams {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (typeof value === 'string') {
      searchParams.set(key, value);
      return;
    }

    if (Array.isArray(value) && value[0]) {
      searchParams.set(key, value[0]);
    }
  });

  return searchParams;
}
