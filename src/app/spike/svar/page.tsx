'use client';

import { SpikePage } from '../../../components/spike/SpikePage';
import { SvarSpike } from '../../../components/spike/SvarSpike';
import { adaptTasksToSvar } from '../../../spike/adapters';

export default function SvarSpikePage() {
  return (
    <SpikePage title="SVAR React Gantt 技术验证">
      {(tasks) => {
        const { tasks: svarTasks, links } = adaptTasksToSvar(tasks);
        return <SvarSpike tasks={svarTasks} links={links} />;
      }}
    </SpikePage>
  );
}
