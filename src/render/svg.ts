import type { DiagramLayout, GanttTask, TaskBar, TaskType } from '../domain/types';

interface RenderSvgOptions {
  width?: number;
  height?: number;
  className?: string;
}

const typeColors: Record<TaskType, { fill: string; stroke: string }> = {
  requirement: { fill: '#f1f4fb', stroke: '#3e4c5c' },
  development: { fill: '#e7f6ec', stroke: '#4a9b68' },
  integration: { fill: '#e7f6ec', stroke: '#4a9b68' },
  test: { fill: '#e7f6ec', stroke: '#4a9b68' },
  release: { fill: '#f1f4fb', stroke: '#3e4c5c' },
};

const ownerPalette = ['#a855f7', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#6366f1'];

export function renderDiagramSvg(layout: DiagramLayout, options: RenderSvgOptions = {}): string {
  const width = options.width ?? layout.width;
  const height = options.height ?? layout.height;
  const className = options.className ? ` class="${escapeAttribute(options.className)}"` : '';

  return [
    `<svg xmlns="http://www.w3.org/2000/svg"${className} viewBox="0 0 ${layout.width} ${layout.height}" width="${width}" height="${height}" role="img" aria-label="甘特关系图">`,
    '<defs>',
    '<marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">',
    '<path d="M0,0 L9,3 L0,6 z" fill="#000000" />',
    '</marker>',
    '</defs>',
    `<rect width="${layout.width}" height="${layout.height}" fill="#ffffff" />`,
    ...layout.weeks.flatMap((week) => [
      `<g data-week="${week.index}">`,
      `<rect x="${week.x}" y="0" width="${week.width}" height="${layout.height}" fill="#ffffff" />`,
      `<line x1="${week.x}" y1="0" x2="${week.x}" y2="${layout.height}" stroke="#e5e7eb" />`,
      `<text x="${week.x + week.width / 2}" y="36" text-anchor="middle" fill="#111827" font-size="16" font-weight="600">${escapeText(week.label)}</text>`,
      '</g>',
    ]),
    `<line x1="0" y1="52" x2="${layout.width}" y2="52" stroke="#e5e7eb" />`,
    ...layout.bars.map(renderTaskBar),
    '<g fill="none" stroke="#000000" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#arrow)">',
    ...layout.edges.map((edge) => `<path d="${escapeAttribute(edge.path)}" />`),
    '</g>',
    '</svg>',
  ].join('');
}

function renderTaskBar(bar: TaskBar): string {
  const { task, x, y, width, height } = bar;
  const colors = typeColors[task.type ?? 'requirement'];
  const ownerParts = splitOwners(task);

  const chips = ownerParts.map((owner, index) => ({
    ...renderOwnerChip(owner, index),
  }));
  const chipsTotalWidth = chips.reduce((sum, chip) => sum + chip.width, 0);
  let chipStartX = x + width / 2 - chipsTotalWidth / 2;
  const chipY = y + height - 22;

  const chipsSvg = chips
    .map((chip) => {
      const result = chip.svg(chipStartX, chipY);
      chipStartX += chip.width;
      return result;
    })
    .join('');

  return [
    '<g>',
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="${colors.fill}" stroke="${colors.stroke}" stroke-width="1.5" />`,
    `<text x="${x + width / 2}" y="${y + 24}" text-anchor="middle" fill="#1f2937" font-size="14" font-weight="600">${escapeText(task.name)}</text>`,
    chipsSvg,
    '</g>',
  ].join('');
}

interface OwnerChip {
  width: number;
  svg: (baseX: number, baseY: number) => string;
}

function renderOwnerChip(owner: string, index: number): OwnerChip {
  const fill = ownerPalette[index % ownerPalette.length];
  const initials = owner.slice(-2);
  const textWidth = estimateTextWidth(owner, 12);
  const avatarRadius = 8;
  const gap = 6;
  const width = avatarRadius * 2 + gap + textWidth;

  return {
    width,
    svg: (baseX: number, baseY: number) => {
      const cx = round(baseX + avatarRadius);
      const cy = round(baseY + avatarRadius);
      const textX = round(baseX + avatarRadius * 2 + gap);
      const textY = round(baseY + avatarRadius + 3);
      return [
        '<g>',
        `<circle cx="${cx}" cy="${cy}" r="${avatarRadius}" fill="${fill}" />`,
        `<text x="${cx}" y="${textY}" text-anchor="middle" fill="#ffffff" font-size="9" font-weight="600">${escapeText(initials)}</text>`,
        `<text x="${textX}" y="${textY}" fill="#374151" font-size="12">${escapeText(owner)}</text>`,
        '</g>',
      ].join('');
    },
  };
}

function estimateTextWidth(text: string, fontSize: number): number {
  let width = 0;
  for (const char of text) {
    width += char.charCodeAt(0) > 127 ? fontSize * 1.05 : fontSize * 0.55;
  }
  return width;
}

function splitOwners(task: GanttTask): string[] {
  return task.owner?.split('/').map((part) => part.trim()).filter(Boolean) ?? [];
}

function round(value: number): number {
  return Math.round(value);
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
