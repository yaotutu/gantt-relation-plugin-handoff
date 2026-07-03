'use client';

import { useEffect, useState } from 'react';
import { Gantt } from '@svar-ui/react-gantt';
import '@svar-ui/react-gantt/all.css';
import type { SvarLink, SvarTask } from '../../spike/adapters';

interface SvarSpikeProps {
  tasks: SvarTask[];
  links: SvarLink[];
}

export function SvarSpike({ tasks, links }: SvarSpikeProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="spike-loading">加载 SVAR Gantt...</div>;
  }

  return (
    <div className="spike-canvas svar-canvas">
      <Gantt
        tasks={tasks}
        links={links}
        readonly
        displayMode="chart"
        columns={[]}
        cellWidth={36}
        cellHeight={40}
      />
    </div>
  );
}
