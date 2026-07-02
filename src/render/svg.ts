import type { DiagramLayout, GanttTask, TaskBar, TaskType } from '../domain/types';

interface RenderSvgOptions {
  width?: number;
  height?: number;
  className?: string;
}

const typeColors: Record<TaskType, { fill: string; stroke: string }> = {
  requirement: { fill: '#f2f5fb', stroke: '#5f6b7a' },
  development: { fill: '#dff6e6', stroke: '#55ae75' },
  integration: { fill: '#dff6e6', stroke: '#55ae75' },
  test: { fill: '#dff6e6', stroke: '#55ae75' },
  release: { fill: '#f2f5fb', stroke: '#5f6b7a' },
};

export function renderDiagramSvg(layout: DiagramLayout, options: RenderSvgOptions = {}): string {
  const width = options.width ?? layout.width;
  const height = options.height ?? layout.height;
  const className = options.className ? ` class="${escapeAttribute(options.className)}"` : '';

  return [
    `<svg xmlns="http://www.w3.org/2000/svg"${className} viewBox="0 0 ${layout.width} ${layout.height}" width="${width}" height="${height}" role="img" aria-label="甘特关系图">`,
    '<defs>',
    '<marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">',
    '<path d="M0,0 L0,6 L7,3 z" fill="#3f454c" />',
    '</marker>',
    '</defs>',
    `<rect width="${layout.width}" height="${layout.height}" fill="#ffffff" />`,
    ...layout.weeks.flatMap((week) => [
      `<g data-week="${week.index}">`,
      `<rect x="${week.x}" y="0" width="${week.width}" height="${layout.height}" fill="#ffffff" />`,
      `<line x1="${week.x}" y1="0" x2="${week.x}" y2="${layout.height}" stroke="#d9dee7" />`,
      `<text x="${week.x + week.width / 2}" y="26" text-anchor="middle" fill="#101828" font-size="8" font-weight="700">${escapeText(week.label)}</text>`,
      '</g>',
    ]),
    `<line x1="0" y1="40" x2="${layout.width}" y2="40" stroke="#d9dee7" />`,
    '<g fill="none" stroke="#3f454c" stroke-width="1.25" marker-end="url(#arrow)">',
    ...layout.edges.map((edge) => `<path d="${escapeAttribute(edge.path)}" />`),
    '</g>',
    ...layout.bars.map(renderTaskBar),
    '</svg>',
  ].join('');
}

function renderTaskBar(bar: TaskBar): string {
  const { task, x, y, width, height } = bar;
  const colors = typeColors[task.type ?? 'requirement'];
  const progressWidth = (Math.max(0, Math.min(100, task.progress ?? 0)) * width) / 100;
  const ownerParts = splitOwners(task);
  const ownerStartX = x + width / 2 - ownerParts.length * 22;

  return [
    '<g>',
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="2" fill="${colors.fill}" stroke="${colors.stroke}" />`,
    progressWidth > 0
      ? `<rect x="${x}" y="${y}" width="${progressWidth}" height="${height}" rx="2" fill="${colors.stroke}" opacity="0.08" />`
      : '',
    `<text x="${x + width / 2}" y="${y + 11}" text-anchor="middle" fill="#1f2937" font-size="8" font-weight="600">${escapeText(task.name)}</text>`,
    ...ownerParts.map((owner, index) => renderOwner(owner, index, ownerStartX, y + 20)),
    '</g>',
  ].join('');
}

function renderOwner(owner: string, index: number, startX: number, y: number): string {
  const x = startX + index * 48;
  const fill = index % 2 ? '#9aa4b2' : '#c77dff';
  return [
    '<g>',
    `<circle cx="${x}" cy="${y}" r="4" fill="${fill}" />`,
    `<text x="${x + 7}" y="${y + 3}" fill="#475467" font-size="7">${escapeText(owner)}</text>`,
    '</g>',
  ].join('');
}

function splitOwners(task: GanttTask): string[] {
  return task.owner?.split('/').map((part) => part.trim()).filter(Boolean) ?? [];
}

function escapeText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttribute(value: string): string {
  return escapeText(value).replace(/"/g, '&quot;');
}
