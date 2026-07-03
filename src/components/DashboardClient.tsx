'use client';

import { useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { GanttDiagram } from './GanttDiagram';
import { Toolbar } from './Toolbar';
import type { DashboardSourceParams } from '../data/sourceParams';
import { buildDiagramLayout } from '../domain/layout';
import type { GanttTask, LayoutOptions } from '../domain/types';
import { validateTasks } from '../domain/validation';
import { downloadSvgAsPng, downloadTextFile } from '../export/download';
import { renderDiagramSvg } from '../render/svg';

const layoutOptions: LayoutOptions = {
  weekWidth: 320,
  laneHeaderWidth: 0,
  rowHeight: 88,
  laneGap: 12,
  barHeight: 56,
  topPadding: 64,
  leftPadding: 16,
};

interface DashboardMeta {
  recordCount: number;
  fieldCount: number;
  matchedFields: string[];
  missingRequiredFields: string[];
  missingOptionalFields: string[];
}

interface DashboardResult {
  ok: boolean;
  tasks: GanttTask[];
  meta?: DashboardMeta;
  error?: string;
  loadedAt: string;
}

interface DashboardClientProps {
  initialResult: DashboardResult;
  source?: DashboardSourceParams;
}

export function DashboardClient({ initialResult, source }: DashboardClientProps) {
  const [zoom, setZoom] = useState(0.78);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [result, setResult] = useState<DashboardResult>(initialResult);
  const [isRefreshing, setIsRefreshing] = useState(Boolean(source));
  const tasks = result.tasks;
  const layout = useMemo(() => buildDiagramLayout(tasks, layoutOptions), [tasks]);
  const issues = useMemo(() => validateTasks(tasks), [tasks]);
  const exportSvgText = useMemo(() => renderDiagramSvg(layout), [layout]);

  useEffect(() => {
    if (!source) return;
    void refresh();
  }, []);

  const refresh = async () => {
    if (!source) return;
    setIsRefreshing(true);
    try {
      const response = await fetch(`/api/tasks?${toSearchParams(source).toString()}`, { cache: 'no-store' });
      const nextResult = (await response.json()) as DashboardResult;
      setResult(nextResult);
    } catch (error) {
      setResult({
        ok: false,
        tasks: [],
        error: error instanceof Error ? error.message : String(error),
        loadedAt: new Date().toISOString(),
      });
    } finally {
      setIsRefreshing(false);
    }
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
          <h1>高能数造 ERP 系统升级优化项目 - 进度计划</h1>
          <p>
            数据来自飞书多维表格
            {source?.viewId ? ` / 当前视图 ${source.viewId}` : ''}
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
          onRefresh={refresh}
        />
      </header>
      <ErrorBoundary>
        <section className="status-strip">
          <span>{result.ok ? '已连接飞书多维表格' : '读取失败'}</span>
          <span>{result.ok ? `${result.meta?.recordCount ?? result.tasks.length} 条记录` : '0 条记录'}</span>
          <span>{layout.edges.length} 条依赖</span>
          <span>{issues.length} 条校验提示</span>
          <span>最后刷新：{formatLoadedAt(result.loadedAt)}</span>
          {isRefreshing && <span>刷新中</span>}
          {source?.returnUrl && (
            <a className="return-link" href={source.returnUrl}>
              返回多维表格
            </a>
          )}
        </section>
        {!result.error && isRefreshing && (
          <section className="load-messages muted dashboard-message">
            <p>正在从飞书多维表格读取数据...</p>
          </section>
        )}
        {result.error && (
          <section className="load-messages dashboard-message">
            <p>{result.error}</p>
          </section>
        )}
        {result.meta?.missingOptionalFields && result.meta.missingOptionalFields.length > 0 && (
          <section className="load-messages muted dashboard-message">
            <p>可选字段未匹配：{result.meta.missingOptionalFields.join('、')}</p>
          </section>
        )}
        <section className="diagram-shell standalone">
          <div className="canvas-scroll">
            <GanttDiagram layout={layout} zoom={zoom} />
          </div>
        </section>
      </ErrorBoundary>
    </main>
  );
}

function toSearchParams(source: DashboardSourceParams): URLSearchParams {
  const params = new URLSearchParams({
    base: source.baseToken,
    table: source.tableId,
    dependency: source.dependencyMode,
  });

  if (source.viewId) params.set('view', source.viewId);
  if (source.returnUrl) params.set('returnUrl', source.returnUrl);
  return params;
}

function formatLoadedAt(value: string): string {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(value));
}
