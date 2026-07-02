import { useEffect, useMemo, useState } from 'react';
import { GanttDiagram } from './components/GanttDiagram';
import { Toolbar } from './components/Toolbar';
import { readTasksFromActiveBase } from './data/baseAdapter';
import { realBaseFieldMapping, type DependencyMode } from './data/fieldMapping';
import { mockTasks } from './data/mockTasks';
import { buildDiagramLayout } from './domain/layout';
import type { GanttTask, LayoutOptions } from './domain/types';
import { validateTasks } from './domain/validation';
import { downloadSvgAsPng, downloadTextFile } from './export/download';
import { renderDiagramSvg } from './render/svg';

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
  const [dependencyMode, setDependencyMode] = useState<DependencyMode>('inferred');
  const layout = useMemo(() => buildDiagramLayout(tasks, layoutOptions), [tasks]);
  const issues = useMemo(() => validateTasks(tasks), [tasks]);
  const exportSvgText = useMemo(() => renderDiagramSvg(layout), [layout]);

  useEffect(() => {
    void refreshFromBase();
  }, []);

  const refreshFromBase = async () => {
    const result = await readTasksFromActiveBase(realBaseFieldMapping, dependencyMode);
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
    downloadTextFile('gantt-relation.svg', exportSvgText, 'image/svg+xml;charset=utf-8');
  };

  const exportPng = async () => {
    await downloadSvgAsPng('gantt-relation.png', exportSvgText, layout.width, layout.height, 3);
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
          <label className="field-control">
            <span>依赖来源</span>
            <select
              value={dependencyMode}
              onChange={(event) => setDependencyMode(event.target.value as DependencyMode)}
            >
              <option value="inferred">按任务逻辑推断</option>
              <option value="field">读取前置任务字段</option>
              <option value="none">不显示依赖</option>
            </select>
          </label>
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
              <dd>{dependencyMode === 'inferred' ? '按任务逻辑推断' : dependencyMode === 'field' ? '读取前置任务字段' : '不显示依赖'}</dd>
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
        <div className="canvas-scroll">
          <GanttDiagram layout={layout} zoom={zoom} />
        </div>
      </section>
    </main>
  );
}
