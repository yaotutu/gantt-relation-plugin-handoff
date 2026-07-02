import { Download, Expand, ImageDown, Maximize2, Minus, Plus, RefreshCw } from 'lucide-react';

interface ToolbarProps {
  zoom: number;
  isFullscreen: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onToggleFullscreen: () => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onRefresh: () => void;
}

export function Toolbar({
  zoom,
  isFullscreen,
  onZoomIn,
  onZoomOut,
  onFit,
  onToggleFullscreen,
  onExportSvg,
  onExportPng,
  onRefresh,
}: ToolbarProps) {
  return (
    <div className="toolbar" aria-label="diagram tools">
      <button type="button" onClick={onRefresh} title="刷新">
        <RefreshCw size={16} />
      </button>
      <div className="toolbar-segment">
        <button type="button" onClick={onZoomOut} title="缩小">
          <Minus size={16} />
        </button>
        <span className="zoom-label">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={onZoomIn} title="放大">
          <Plus size={16} />
        </button>
        <button type="button" onClick={onFit} title="适应宽度">
          <Expand size={16} />
        </button>
      </div>
      <button type="button" onClick={onToggleFullscreen} title={isFullscreen ? '退出全屏' : '全屏查看'}>
        <Maximize2 size={16} />
      </button>
      <button type="button" onClick={onExportSvg} title="导出 SVG">
        <Download size={16} />
        <span>SVG</span>
      </button>
      <button type="button" onClick={onExportPng} title="导出 PNG">
        <ImageDown size={16} />
        <span>PNG</span>
      </button>
    </div>
  );
}
