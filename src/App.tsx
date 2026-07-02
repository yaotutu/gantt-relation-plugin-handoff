import { useEffect, useMemo, useRef, useState } from 'react';
import { GanttDiagram } from './components/GanttDiagram';
import { Toolbar } from './components/Toolbar';
import { readTasksFromActiveBase } from './data/baseAdapter';
import { defaultFieldMapping } from './data/fieldMapping';
import { mockTasks } from './data/mockTasks';
import { buildDiagramLayout } from './domain/layout';
import type { GanttTask, LayoutOptions } from './domain/types';
import { validateTasks } from './domain/validation';
import { downloadNodeAsPng, downloadTextFile, serializeSvg } from './export/download';

const layoutOptions: LayoutOptions = {
  weekWidth: 240,
  laneHeaderWidth: 0,
  rowHeight: 44,
  laneGap: 8,
  barHeight: 28,
  topPadding: 52,
  leftPadding: 12,
};

export function App() {
  const [zoom, setZoom] = useState(0.78);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tasks, setTasks] = useState<GanttTask[]>(mockTasks);
  const [source, setSource] = useState<'base' | 'mock'>('mock');
  const [loadMessages, setLoadMessages] = useState<string[]>([]);
  const exportRef = useRef<HTMLDivElement>(null);
  const layout = useMemo(() => buildDiagramLayout(tasks, layoutOptions), [tasks]);
  const issues = useMemo(() => validateTasks(tasks), [tasks]);

  useEffect(() => {
    void refreshFromBase();
  }, []);

  const refreshFromBase = async () => {
    const result = await readTasksFromActiveBase(defaultFieldMapping);
    if (result.source === 'base' && result.tasks.length > 0) {
      setTasks(result.tasks);
      setSource('base');
      setLoadMessages(result.errors);
      return;
    }

    setTasks(mockTasks);
    setSource('mock');
    setLoadMessages(result.errors);
  };

  const exportSvg = () => {
    const svg = exportRef.current?.querySelector('svg');
    if (!svg) return;
    downloadTextFile('gantt-relation.svg', serializeSvg(svg), 'image/svg+xml;charset=utf-8');
  };

  const exportPng = async () => {
    if (!exportRef.current) return;
    await downloadNodeAsPng('gantt-relation.png', exportRef.current);
  };

  return (
    <main className={`app-shell ${isFullscreen ? 'fullscreen' : ''}`}>
      <header className="app-header">
        <div>
          <h1>甘特关系图</h1>
          <p>
            从多维表格任务数据生成时间轴依赖图，当前数据源：
            {source === 'base' ? '当前多维表格' : '本地样例数据'}
          </p>
        </div>
        <Toolbar
          zoom={zoom}
          isFullscreen={isFullscreen}
          onZoomIn={() => setZoom((value) => Math.min(1.6, value + 0.1))}
          onZoomOut={() => setZoom((value) => Math.max(0.25, value - 0.1))}
          onFit={() => setZoom(0.5)}
          onToggleFullscreen={() => setIsFullscreen((value) => !value)}
          onExportSvg={exportSvg}
          onExportPng={exportPng}
          onRefresh={refreshFromBase}
        />
      </header>
      <section className="diagram-shell">
        <aside className="config-panel">
          <h2>目标图还原</h2>
          <dl>
            <div>
              <dt>横向</dt>
              <dd>按周时间轴</dd>
            </div>
            <div>
              <dt>纵向</dt>
              <dd>泳道字段控制排版行</dd>
            </div>
            <div>
              <dt>依赖</dt>
              <dd>前置任务折线连接</dd>
            </div>
            <div>
              <dt>输出</dt>
              <dd>SVG / PNG 宽幅导出</dd>
            </div>
          </dl>
          <div className="summary-grid">
            <div>
              <strong>{tasks.length}</strong>
              <span>任务</span>
            </div>
            <div>
              <strong>{layout.edges.length}</strong>
              <span>依赖</span>
            </div>
            <div>
              <strong>{issues.length}</strong>
              <span>提示</span>
            </div>
          </div>
          {loadMessages.length > 0 && (
            <div className="load-messages">
              {loadMessages.map((message) => (
                <p key={message}>{message}</p>
              ))}
            </div>
          )}
        </aside>
        <div className="canvas-scroll" ref={exportRef}>
          <GanttDiagram layout={layout} issues={issues} zoom={zoom} />
        </div>
      </section>
    </main>
  );
}
