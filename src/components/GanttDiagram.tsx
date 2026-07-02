import { useMemo } from 'react';
import type { DiagramLayout } from '../domain/types';
import { renderDiagramSvg } from '../render/svg';

interface GanttDiagramProps {
  layout: DiagramLayout;
  zoom: number;
}

export function GanttDiagram({ layout, zoom }: GanttDiagramProps) {
  const svg = useMemo(
    () =>
      renderDiagramSvg(layout, {
        width: layout.width * zoom,
        height: layout.height * zoom,
        className: 'gantt-svg',
      }),
    [layout, zoom],
  );

  return (
    <div className="diagram-stage" style={{ width: layout.width * zoom, height: layout.height * zoom }}>
      <div dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
}
