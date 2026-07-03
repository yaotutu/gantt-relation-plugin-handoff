declare module 'frappe-gantt' {
  export interface FrappeGanttTask {
    id: string;
    name: string;
    start: string;
    end: string;
    progress?: number;
    dependencies?: string;
    custom_class?: string;
  }

  export interface FrappeGanttOptions {
    view_mode?: string;
    date_format?: string;
    language?: string;
    custom_popup_html?: (task: FrappeGanttTask) => string;
    [key: string]: unknown;
  }

  export default class Gantt {
    constructor(
      wrapper: HTMLElement | string,
      tasks: FrappeGanttTask[],
      options?: FrappeGanttOptions,
    );
    refresh(tasks: FrappeGanttTask[]): void;
    update_task(id: string, details: Partial<FrappeGanttTask>): void;
    change_view_mode(mode: string): void;
  }
}
