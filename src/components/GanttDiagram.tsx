import type { DiagramLayout, GanttTask, TaskType } from '../domain/types';
import type { ValidationIssue } from '../domain/validation';

interface GanttDiagramProps {
  layout: DiagramLayout;
  issues: ValidationIssue[];
  zoom: number;
}

const typeColors: Record<TaskType, { fill: string; stroke: string }> = {
  requirement: { fill: '#f2f5fb', stroke: '#5f6b7a' },
  development: { fill: '#dff6e6', stroke: '#55ae75' },
  integration: { fill: '#dff6e6', stroke: '#55ae75' },
  test: { fill: '#dff6e6', stroke: '#55ae75' },
  release: { fill: '#f2f5fb', stroke: '#5f6b7a' },
};

export function GanttDiagram({ layout, issues, zoom }: GanttDiagramProps) {
  return (
    <div className="diagram-stage" style={{ width: layout.width * zoom, height: layout.height * zoom }}>
      <svg
        className="gantt-svg"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        width={layout.width * zoom}
        height={layout.height * zoom}
        role="img"
        aria-label="甘特关系图"
      >
        <defs>
          <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
            <path d="M0,0 L0,6 L7,3 z" fill="#3f454c" />
          </marker>
        </defs>
        <rect width={layout.width} height={layout.height} fill="#ffffff" />
        {layout.weeks.map((week) => (
          <g key={week.index}>
            <rect x={week.x} y={0} width={week.width} height={layout.height} fill="#ffffff" />
            <line x1={week.x} y1={0} x2={week.x} y2={layout.height} stroke="#d9dee7" />
            <text x={week.x + week.width / 2} y={26} textAnchor="middle" className="week-label">
              {week.label}
            </text>
          </g>
        ))}
        <line x1={0} y1={40} x2={layout.width} y2={40} stroke="#d9dee7" />
        {layout.lanes.map((lane) => (
          <g key={lane.name}>
            <rect x={0} y={lane.y} width={layout.width} height={lane.height} fill="transparent" />
          </g>
        ))}
        <g fill="none" stroke="#3f454c" strokeWidth={1.25} markerEnd="url(#arrow)">
          {layout.edges.map((edge) => (
            <path key={edge.id} d={edge.path} />
          ))}
        </g>
        {layout.bars.map((bar) => (
          <TaskBar key={bar.task.id} task={bar.task} x={bar.x} y={bar.y} width={bar.width} height={bar.height} />
        ))}
      </svg>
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

function TaskBar({ task, x, y, width, height }: { task: GanttTask; x: number; y: number; width: number; height: number }) {
  const colors = typeColors[task.type ?? 'requirement'];
  const progressWidth = Math.max(0, Math.min(100, task.progress ?? 0)) * width / 100;
  const ownerParts = task.owner?.split('/').map((part) => part.trim()).filter(Boolean) ?? [];

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={2} fill={colors.fill} stroke={colors.stroke} />
      {progressWidth > 0 && <rect x={x} y={y} width={progressWidth} height={height} rx={2} fill={colors.stroke} opacity={0.08} />}
      <text x={x + width / 2} y={y + 11} textAnchor="middle" className="task-title">
        {task.name}
      </text>
      <g transform={`translate(${x + width / 2 - ownerParts.length * 22}, ${y + 20})`}>
        {ownerParts.map((owner, index) => (
          <g key={owner} transform={`translate(${index * 48}, 0)`}>
            <circle cx={0} cy={0} r={4} fill={index % 2 ? '#9aa4b2' : '#c77dff'} />
            <text x={7} y={3} className="task-owner">
              {owner}
            </text>
          </g>
        ))}
      </g>
    </g>
  );
}
