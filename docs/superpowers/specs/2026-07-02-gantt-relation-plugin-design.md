# Gantt Relation Plugin Design

## Goal

Build a Feishu Base sidebar plugin that reads task records from a bitable and renders an automatic time-axis relationship diagram: weekly timeline, date-sized task bars, swimlanes, and dependency arrows.

## Product Scope

The first version focuses on a controllable SVG experience inside the plugin:

- Sidebar preview of the generated diagram.
- Fullscreen view for wide diagrams with horizontal scrolling and zoom.
- PNG export for reports, chats, and documents.
- SVG export for high-resolution reuse.

Writing nodes into Feishu Whiteboard is out of scope for the first version because the core user value is table-driven generation, and SVG rendering is more predictable.

## Data Model

The plugin reads a task table with configurable field mappings:

- Task ID: stable unique value, with record ID fallback.
- Task name: label displayed in the task bar.
- Start date and end date: determine horizontal position and width.
- Predecessors: linked records or IDs that generate dependency edges.
- Owner: displayed in bars and available for filtering.
- Swimlane: vertical grouping, usually system/module or an explicit lane field.
- Sort order: stable ordering inside a lane.
- Type/status/progress: color and detail metadata.

Mock data will be included so the renderer works before Base SDK integration.

## Architecture

The implementation is a React + Vite + TypeScript app. Layout and validation are pure TypeScript modules with unit tests, while React components only render already-computed diagram data.

Core modules:

- `src/domain/types.ts`: task, edge, field mapping, and diagram layout types.
- `src/domain/layout.ts`: week scale, task bar coordinates, lanes, and dependency paths.
- `src/domain/validation.ts`: missing dates, invalid ranges, broken predecessors, cycles, and schedule warnings.
- `src/data/mockTasks.ts`: representative fixture data.
- `src/data/baseAdapter.ts`: Base JS SDK read path, isolated from renderer.
- `src/components/*`: sidebar controls, SVG diagram, toolbar, fullscreen view, issue panel.
- `src/export/*`: SVG serialization and PNG export.

## Layout Rules

The timeline is constrained by calendar weeks. Each week has a fixed pixel width. Task `x` and `width` are derived from start and end dates, while `y` is derived from swimlane and sort order.

Dependency edges connect the right center of a predecessor bar to the left center of a successor bar using simple orthogonal SVG paths. The first version prioritizes readable deterministic paths over full obstacle avoidance.

## Error Handling

Before rendering, the plugin reports actionable issues:

- Missing start or end dates.
- End date earlier than start date.
- Predecessor references that cannot be resolved.
- Cyclic dependencies.
- Successor tasks that start before predecessor tasks end.

Blocking data issues appear in the sidebar issue panel. Non-blocking schedule warnings still allow rendering.

## Testing

Unit tests cover layout and validation before production code changes:

- Week range and coordinate calculation.
- Lane ordering and fallback sorting.
- Dependency extraction from predecessor references.
- Cycle detection and schedule warnings.

Manual verification covers browser rendering, fullscreen behavior, and export buttons.
