import { useMemo } from 'react';
import type { DiagramLayout } from '../domain/types';
import type { ValidationIssue } from '../domain/validation';
import { renderDiagramSvg } from '../render/svg';

interface GanttDiagramProps {
  layout: DiagramLayout;
  issues: ValidationIssue[];
  zoom: number;
}

export function GanttDiagram({ layout, issues, zoom }: GanttDiagramProps) {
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
      {issues.length > 0 && (
        <div className="issue-panel">
          {issues.slice(0, 5).map((issue) => (
            <div key={`${issue.code}-${issue.taskId}-${issue.relatedTaskId ?? ''}`} className={`issue-item ${issue.severity}`}>
              {issue.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
