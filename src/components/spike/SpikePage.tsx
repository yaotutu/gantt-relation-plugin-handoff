'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { GanttTask } from '../../domain/types';

interface SpikePageProps {
  title: string;
  children: (tasks: GanttTask[]) => ReactNode;
}

export function SpikePage({ title, children }: SpikePageProps) {
  const [tasks, setTasks] = useState<GanttTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchTasks() {
      try {
        const response = await fetch(`/api/tasks${window.location.search}`, {
          cache: 'no-store',
        });
        const result = (await response.json()) as {
          ok: boolean;
          tasks: GanttTask[];
          error?: string;
        };

        if (cancelled) return;

        if (!result.ok) {
          setError(result.error ?? '加载失败');
          setTasks([]);
        } else {
          setTasks(result.tasks);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchTasks();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="spike-shell">
      <header className="spike-header">
        <h1>{title}</h1>
        <a href="/" className="spike-back">返回主页面</a>
      </header>
      <section className="spike-status">
        {loading && <span>加载中...</span>}
        {!loading && !error && <span>{tasks.length} 条任务</span>}
        {error && <span className="spike-error">{error}</span>}
      </section>
      {!loading && !error && children(tasks)}
    </main>
  );
}
