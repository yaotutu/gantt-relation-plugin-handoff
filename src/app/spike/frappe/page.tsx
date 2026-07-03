'use client';

import { SpikePage } from '../../../components/spike/SpikePage';
import { FrappeSpike } from '../../../components/spike/FrappeSpike';
import { adaptTasksToFrappe } from '../../../spike/adapters';

export default function FrappeSpikePage() {
  return (
    <SpikePage title="Frappe Gantt 技术验证">
      {(tasks) => {
        const frappeTasks = adaptTasksToFrappe(tasks);
        return <FrappeSpike tasks={frappeTasks} />;
      }}
    </SpikePage>
  );
}
