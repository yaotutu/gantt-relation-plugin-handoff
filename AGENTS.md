# AGENTS.md

## Project Goal

Build a Feishu Base sidebar plugin that automatically renders a wide project dependency gantt diagram from bitable task data. The target visual is the user's screenshot: weekly timeline across the top, compact task bars, pale gray requirement blocks, pale green development blocks, owner chips inside bars, and thin orthogonal dependency lines across systems and weeks.

This is not a generic gantt chart and not a generic DAG layout. The timeline is the hard horizontal constraint; vertical placement should be controlled by table fields so the output can match an intentionally arranged project relationship diagram.

## Current Product Direction

First version:

- Read task data from Feishu Base when running in the plugin environment.
- Fall back to local mock data during development.
- Render the chart as SVG in the sidebar app.
- Provide a wide scrollable canvas with zoom controls.
- Export SVG and PNG.

Do not prioritize writing nodes into Feishu Whiteboard for the first version. The stable path is Base data -> layout calculation -> SVG preview/export.

## Current Implementation State

The repository now contains a working React/Vite/TypeScript prototype.

Important files:

- `src/domain/types.ts`: shared task, layout, edge, and diagram types.
- `src/domain/layout.ts`: pure layout engine for week columns, task bars, lanes, and dependency paths.
- `src/domain/layout.test.ts`: layout tests.
- `src/domain/validation.ts`: data validation for missing dates, invalid ranges, unknown predecessors, cycles, and schedule overlap warnings.
- `src/domain/validation.test.ts`: validation tests.
- `src/data/mockTasks.ts`: screenshot-style mock data with MCS/MES/PMS/SMS/CRM/BOM/integration tasks.
- `src/data/baseAdapter.ts`: Feishu Base SDK read adapter with local fallback behavior.
- `src/data/fieldMapping.ts`: default field names for the recommended task table schema.
- `src/components/GanttDiagram.tsx`: SVG renderer.
- `src/components/Toolbar.tsx`: refresh, zoom, fullscreen, SVG export, PNG export controls.
- `src/render/svg.ts`: pure layout-to-SVG string renderer shared by preview and export.
- `src/render/svg.test.ts`: standalone SVG rendering tests.
- `src/export/download.ts`: file download and full-canvas SVG-to-PNG helpers.
- `src/App.tsx`: app orchestration, data loading, layout, validation, and toolbar wiring.
- `src/styles.css`: application and diagram styling.

Current saved Git commit:

```text
2ab144b feat: build gantt relation plugin prototype
```

## Commands

Install dependencies:

```bash
npm install
```

Run local development server:

```bash
npm run dev -- --host 0.0.0.0
```

Default local URL:

```text
http://localhost:5173/
```

Run tests:

```bash
npm test -- --run
```

Build:

```bash
npm run build
```

Known build note: Vite currently warns about large chunks, mainly because Base SDK and export dependencies are bundled. This is acceptable for the prototype, but later optimization can use dynamic imports or manual chunks.

## Data Schema Assumptions

Default field mapping is defined in `src/data/fieldMapping.ts`.

Recommended Base fields:

- `任务ID`
- `任务名称`
- `开始日期`
- `结束日期`
- `前置任务`
- `负责人`
- `系统/模块`
- `排序`
- `任务类型`
- `状态`
- `进度`

For screenshot-level layout control, add or reuse a vertical layout field:

- `泳道` or a row-like field, used as the vertical placement band.
- `排序`, used to order tasks within that band.

The current mock uses `lane: row-01`, `row-02`, etc. This is intentional: those rows represent visual placement rows rather than visible lane labels. The renderer currently hides lane labels to match the screenshot.

## Visual Target Notes

The screenshot target has these important details:

- White background with subtle weekly grid columns.
- Week labels include date ranges, e.g. `Week 1 (7.07-7.13)`.
- Task blocks are compact, with small centered text.
- Requirement/planning blocks are pale gray-blue.
- Development/integration blocks are pale green.
- Owner names are shown as small colored dots plus text.
- Dependency lines are thin dark gray orthogonal paths.
- The graph is very wide and must remain horizontally scrollable/exportable.

When optimizing, compare against the screenshot before adding generic product features.

## Next Optimization Priorities

1. Improve edge routing:
   - Add simple routing channels above/between task rows.
   - Reduce line overlaps through task blocks.
   - Keep paths orthogonal and screenshot-like.

2. Improve manual layout control:
   - Add support for a dedicated `Y序号` / `排版行` field.
   - Keep hidden lane labels for visual rows.
   - Preserve date-derived x/width as the hard rule.

3. Improve real Base integration:
   - Verify actual SDK record value shapes in a Feishu plugin runtime.
   - Confirm linked-record predecessor parsing.
   - Add field selection UI if default field names do not match.

4. Improve export quality:
   - Add export scale controls.
   - PNG export now renders the full SVG canvas rather than the visible scroll viewport.
   - Add UI controls for PNG scale and export filename.
   - Consider standalone HTML export later.

5. Improve visual fidelity:
   - Fine-tune week width, row height, font size, block padding, border colors, and owner chip spacing.
   - Add target screenshot-like sample data adjustments as needed.

## Development Rules

- Keep layout and validation logic pure and tested.
- Do not put layout calculations into React components.
- Add or update tests before changing layout or validation behavior.
- Use `apply_patch` for manual edits.
- Do not commit generated files: `node_modules/`, `dist/`, `*.tsbuildinfo`, `vite.config.js`, `vite.config.d.ts`.
- Before claiming work is complete, run:

```bash
npm test -- --run
npm run build
```

## Feishu / Lark Context

The previous handoff notes say the machine already has `lark-cli` user authorization. If needed, verify with:

```bash
LARKSUITE_CLI_NO_UPDATE_NOTIFIER=1 LARKSUITE_CLI_NO_SKILLS_NOTIFIER=1 lark-cli auth status --json --verify
```

If Base or docs access lacks scopes, request the minimal needed scope instead of resetting auth from scratch.
