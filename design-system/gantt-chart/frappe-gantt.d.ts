// frappe-gantt 1.2.2 ships no types; declare only the surface this library touches.
declare module '*.css' {
  const url: string;
  export default url;
}

declare module 'frappe-gantt' {
  /** A task as frappe-gantt reads it. `start`/`end` are parsed by its own `date_utils.parse`, which
   *  splits a `YYYY-MM-DD` string on `-`, so that is the form this component hands over. */
  export interface GanttTask {
    id?: string;
    name: string;
    start: string | Date;
    end: string | Date;
    progress?: number;
    dependencies?: Array<string> | string;
    description?: string;
    custom_class?: string;
    color?: string;
    thumbnail?: string;
    invalid?: boolean;
  }

  /** The documented options, as the README's configuration table lists them. */
  export interface GanttOptions {
    arrow_curve?: number;
    auto_move_label?: boolean;
    bar_corner_radius?: number;
    bar_height?: number;
    column_width?: number | null;
    container_height?: 'auto' | number;
    date_format?: string;
    holidays?: Record<string, string | Array<string | Date>>;
    ignore?: string | Array<string | Date>;
    infinite_padding?: boolean;
    language?: string;
    lines?: 'none' | 'vertical' | 'horizontal' | 'both';
    lower_header_height?: number;
    move_dependencies?: boolean;
    padding?: number;
    popup_on?: 'click' | 'hover';
    readonly?: boolean;
    readonly_dates?: boolean;
    readonly_progress?: boolean;
    scroll_to?: 'today' | 'start' | 'end' | string;
    show_expected_progress?: boolean;
    snap_at?: string | null;
    today_button?: boolean;
    upper_header_height?: number;
    view_mode?: string;
    view_mode_select?: boolean;
    view_modes?: Array<string | Record<string, unknown>>;
    on_click?: (task: GanttTask) => void;
    on_double_click?: (task: GanttTask) => void;
    on_date_change?: (task: GanttTask, start: Date, end: Date) => void;
    on_progress_change?: (task: GanttTask, progress: number) => void;
    on_view_change?: (mode: unknown) => void;
  }

  /** The class the package's default export is. The methods listed are the ones the README documents. */
  export default class Gantt {
    constructor(wrapper: string | HTMLElement | SVGElement, tasks: Array<GanttTask>, options?: GanttOptions);
    tasks: Array<GanttTask>;
    change_view_mode(mode: string | Record<string, unknown>, maintain_pos?: boolean): void;
    update_options(options: Partial<GanttOptions>): void;
    update_task(id: string, new_details: Partial<GanttTask>): void;
    scroll_current(): void;
    refresh(tasks: Array<GanttTask>): void;
  }
}
