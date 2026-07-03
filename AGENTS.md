# AGENTS.md

## Project Goal

Build a Feishu Base-driven standalone project dependency gantt dashboard. The target visual is the user's screenshot (now saved at `docs/target-screenshot.png`): weekly timeline across the top, compact task bars, pale gray requirement blocks, pale green development blocks, owner chips inside bars, and thin orthogonal dependency lines across systems and weeks.

This is not a generic gantt chart and not a generic DAG layout. The timeline is the hard horizontal constraint; vertical placement should be controlled by table fields so the output can match an intentionally arranged project relationship diagram.

## Current Product Direction

The product direction has shifted away from the Feishu Base sidebar plugin because the sidebar is too narrow for the wide relationship gantt chart.

Current first version:

- Use Feishu Base as the task data backend.
- Open a standalone Next.js dashboard page from a Base link/button.
- Pass `base`, `table`, and `view` through URL parameters.
- Read Base data on the server through `lark-cli --as user` during local development.
- Return normalized task data from `/api/tasks`.
- Render the chart as SVG in a full-width page.
- Provide zoom, fullscreen, SVG export, and PNG export.

Do not prioritize writing nodes into Feishu Whiteboard for the first version. The stable path is Base data -> server API -> layout calculation -> SVG preview/export.

## Current Implementation State

The repository now contains a working Next.js/React/TypeScript dashboard prototype.

Important files:

- `src/domain/types.ts`: shared task, layout, edge, and diagram types.
- `src/domain/layout.ts`: pure layout engine for week columns, task bars, lanes, and dependency paths.
- `src/domain/layout.test.ts`: layout tests.
- `src/domain/validation.ts`: data validation for missing dates, invalid ranges, unknown predecessors, cycles, and schedule overlap warnings.
- `src/domain/validation.test.ts`: validation tests.
- `src/data/mockTasks.ts`: screenshot-style mock data with MCS/MES/PMS/SMS/CRM/BOM/integration tasks.
- `src/data/fieldMapping.ts`: default field names for the recommended task table schema.
- `src/data/sourceParams.ts`: URL parameter parsing for `base`, `table`, `view`, `dependency`, and `returnUrl`.
- `src/server/larkBaseService.ts`: server-side Feishu Base loader backed by `lark-cli`.
- `src/server/larkCliRecords.ts`: converts `lark-cli base +record-list` matrix output to raw records.
- `src/app/api/tasks/route.ts`: Next API route for task data.
- `src/app/page.tsx`: Next page shell.
- `src/components/DashboardClient.tsx`: browser-side dashboard interactions and rendering orchestration.
- `src/components/GanttDiagram.tsx`: SVG renderer.
- `src/components/Toolbar.tsx`: refresh, zoom, fullscreen, SVG export, PNG export controls.
- `src/render/svg.ts`: pure layout-to-SVG string renderer shared by preview and export.
- `src/render/svg.test.ts`: standalone SVG rendering tests.
- `src/export/download.ts`: file download and full-canvas SVG-to-PNG helpers.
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
npm run dev -- --hostname 0.0.0.0 --port 5174
```

Current real-data local URL:

```text
http://localhost:5174/?base=Hk0bbv69daOwKPsMthlcizaAnEd&table=tbloNvnFFy2KLqAX&view=vewPQ82A4Y&dependency=none
```

Run tests:

```bash
npm test -- --run
```

Build:

```bash
npm run build
```

Known build note: `next build` with Next 16.2.10 produces build traces and `.next` output in this environment, but the command output/exit reporting currently stops after the TypeScript/static-generation phase in the agent harness. Verified working paths are `npx tsc --noEmit`, `npm test -- --run`, `npm run dev`, page HTTP 200, and `/api/tasks` returning 48 real Base records.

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

Current real Base fields used by the local API:

- `所属阶段`
- `任务名称`
- `开始时间`
- `计划完成时间`
- `负责人`
- `当前状态`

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
   - Replace local-development `lark-cli` execution with a formal Feishu company app/service-account backend.
   - Confirm linked-record predecessor parsing once the Base adds a `前置任务` field.
   - Add field auto-discovery/config if default field names do not match future tables.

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
- Do not commit generated files: `node_modules/`, `dist/`, `.next/`, `build*.log`, `*.tsbuildinfo`, `vite.config.js`, `vite.config.d.ts`.
- Before claiming work is complete, run:

```bash
npx tsc --noEmit
npm test -- --run
npm run build
```

## Feishu / Lark Context

The previous handoff notes say the machine already has `lark-cli` user authorization. If needed, verify with:

```bash
LARKSUITE_CLI_NO_UPDATE_NOTIFIER=1 LARKSUITE_CLI_NO_SKILLS_NOTIFIER=1 lark-cli auth status --json --verify
```

If Base or docs access lacks scopes, request the minimal needed scope instead of resetting auth from scratch.
