# Gantt Relation Plugin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a working React/Vite prototype of the Feishu Base gantt relationship sidebar plugin with tested layout logic, mock rendering, export, and an isolated Base SDK adapter.

**Architecture:** Keep gantt calculation in pure TypeScript modules so it can be tested independently from React. Render computed layout as SVG in the sidebar and fullscreen views. Keep Base SDK integration behind a data adapter with mock data as the default development path.

**Tech Stack:** React, Vite, TypeScript, Vitest, SVG, `@lark-base-open/js-sdk`, `html-to-image`.

---

### Task 1: Project Skeleton

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/styles.css`

- [ ] Create the Vite React TypeScript project files.
- [ ] Install dependencies with `npm install`.
- [ ] Run `npm test -- --run` and expect no tests or an empty suite.

### Task 2: Domain Types And Layout

**Files:**
- Create: `src/domain/types.ts`
- Create: `src/domain/layout.test.ts`
- Create: `src/domain/layout.ts`

- [ ] Write failing tests for week range, task coordinates, lane order, and dependency path shape.
- [ ] Run `npm test -- --run src/domain/layout.test.ts` and verify the expected failures.
- [ ] Implement the minimal layout functions.
- [ ] Re-run the layout tests and verify they pass.

### Task 3: Validation

**Files:**
- Create: `src/domain/validation.test.ts`
- Create: `src/domain/validation.ts`

- [ ] Write failing tests for missing dates, reversed dates, unknown predecessors, cycles, and schedule warnings.
- [ ] Run `npm test -- --run src/domain/validation.test.ts` and verify the expected failures.
- [ ] Implement validation.
- [ ] Re-run validation tests and verify they pass.

### Task 4: Mock Data And SVG Renderer

**Files:**
- Create: `src/data/mockTasks.ts`
- Create: `src/components/GanttDiagram.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`

- [ ] Add mock tasks covering cross-week bars, multiple predecessors, cross-lane dependencies, milestones, and a schedule warning.
- [ ] Render week headers, lane labels, task bars, owner labels, and dependency arrows as SVG.
- [ ] Show validation issues in a compact panel.
- [ ] Run tests and `npm run build`.

### Task 5: Fullscreen And Export

**Files:**
- Create: `src/export/download.ts`
- Create: `src/components/Toolbar.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`

- [ ] Add zoom controls and fullscreen-style canvas mode.
- [ ] Add SVG export by serializing the rendered SVG.
- [ ] Add PNG export using `html-to-image`.
- [ ] Run tests and `npm run build`.

### Task 6: Base SDK Adapter

**Files:**
- Create: `src/data/baseAdapter.ts`
- Create: `src/data/fieldMapping.ts`
- Modify: `src/App.tsx`

- [ ] Add field mapping defaults for the recommended table schema.
- [ ] Read records from the active Base table when the SDK is available.
- [ ] Fall back to mock data in local development.
- [ ] Surface missing-field errors in the sidebar.
- [ ] Run tests and `npm run build`.

### Task 7: Local Verification

**Files:**
- Modify as needed based on verification findings.

- [ ] Start `npm run dev -- --host 0.0.0.0`.
- [ ] Open the app in a browser and verify the SVG is non-empty.
- [ ] Verify zoom, horizontal scroll, issue panel, SVG export, and PNG export.
- [ ] Provide the local URL and concise usage notes.
