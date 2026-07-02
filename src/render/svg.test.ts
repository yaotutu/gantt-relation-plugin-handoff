import { describe, expect, it } from 'vitest';
import { buildDiagramLayout } from '../domain/layout';
import type { GanttTask, LayoutOptions } from '../domain/types';
import { renderDiagramSvg } from './svg';

const options: LayoutOptions = {
  weekWidth: 120,
  laneHeaderWidth: 0,
  rowHeight: 40,
  laneGap: 8,
  barHeight: 26,
  topPadding: 44,
  leftPadding: 10,
};

describe('renderDiagramSvg', () => {
  it('renders a standalone SVG with timeline, task bars, owners, and dependency paths', () => {
    const tasks: GanttTask[] = [
      {
        id: 'a',
        name: '需求 <梳理>',
        start: '2026-07-07',
        end: '2026-07-13',
        owner: '王红梅',
        lane: 'row-01',
        type: 'requirement',
      },
      {
        id: 'b',
        name: 'MCS 开发',
        start: '2026-07-14',
        end: '2026-07-20',
        owner: '郭文超 / 外协',
        lane: 'row-02',
        type: 'development',
        predecessors: ['a'],
      },
    ];
    const layout = buildDiagramLayout(tasks, options);

    const svg = renderDiagramSvg(layout);

    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain(`viewBox="0 0 ${layout.width} ${layout.height}"`);
    expect(svg).toContain('Week 1 (7.07-7.13)');
    expect(svg).toContain('需求 &lt;梳理&gt;');
    expect(svg).toContain('郭文超');
    expect(svg).toContain('<path d="M ');
    expect(svg).not.toContain('<梳理>');
  });

  it('can render scaled width and height while preserving the original viewBox', () => {
    const layout = buildDiagramLayout(
      [{ id: 'a', name: '任务 A', start: '2026-07-07', end: '2026-07-07', lane: 'row-01' }],
      options,
    );

    const svg = renderDiagramSvg(layout, { width: layout.width * 2, height: layout.height * 2 });

    expect(svg).toContain(`width="${layout.width * 2}"`);
    expect(svg).toContain(`height="${layout.height * 2}"`);
    expect(svg).toContain(`viewBox="0 0 ${layout.width} ${layout.height}"`);
  });
});
