'use client';

import { useEffect, useRef } from 'react';
import Gantt from 'frappe-gantt';
import type { FrappeTask } from '../../spike/adapters';

interface FrappeSpikeProps {
  tasks: FrappeTask[];
}

export function FrappeSpike({ tasks }: FrappeSpikeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ganttRef = useRef<Gantt | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    ganttRef.current = new Gantt(containerRef.current, tasks, {
      view_mode: 'Week',
      date_format: 'YYYY-MM-DD',
      language: 'zh',
      custom_popup_html: (task) => {
        return `
          <div class="spike-popup">
            <strong>${task.name}</strong>
            <div>${task.start} → ${task.end}</div>
          </div>
        `;
      },
    });

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
      ganttRef.current = null;
    };
  }, [tasks]);

  return <div ref={containerRef} className="spike-canvas frappe-canvas" />;
}
