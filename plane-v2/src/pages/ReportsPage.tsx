import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { AlertTriangle, BarChart3, ChevronDown, Filter, Play, RefreshCw, RotateCcw, WifiOff, X } from "lucide-react";
import { useApp } from "../app/context";
import { memberName, priorityLabel } from "../app/util";
import { usePlane } from "../app/workspace";
import { PageHeader } from "../components/ui";
import {
  DATE_BASIS_LABELS,
  DISTRIBUTION_DIMENSION_LABELS,
  METRIC_LABELS,
  NOTICE_FILTERS_REMOVED,
  PERIOD_LABELS,
  PERIOD_PRESET_OPTIONS,
  PRIORITY_VALUES,
  REPORT_TITLES,
  RETIRED_VIEW_NOTICES,
  VELOCITY_VIEW_LABELS,
  collectAccessibleAssigneeIds,
  collectAccessibleQaEngineerIds,
  collectAccessibleReporterIds,
  collectStatusOptions,
  collectTagOptions,
  collectTicketTypeOptions,
  computeDevelopedReport,
  computeDistributionReport,
  computeVelocityCycleReport,
  computeVelocityPeriodReport,
  defaultReportFilters,
  filtersAreDefaults,
  formatCalendarDateShort,
  formatClockInTimeZone,
  formatNumber,
  formatRangeCaption,
  formatRangeLabel,
  hasNarrowingFilters,
  isValidTimeZone,
  loadReportDataset,
  parseReportQuery,
  parseReportScope,
  pluralize,
  reportPathsFor,
  resolvePeriod,
  resolveSelectedStatusIds,
  serializeReportQuery,
  validateCustomRange,
  type DateBasis,
  type DistributionDimension,
  type DistributionReportResult,
  type Metric,
  type PeriodPreset,
  type ReportDataset,
  type ReportFilters,
  type ReportKind,
  type SeriesReportResult,
  type SimpleOption,
  type StatusFilterOption,
  type VelocityView,
} from "../app/reporting";

// ── Small presentational components ────────────────────────────────────────

function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % options.length;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + options.length) % options.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = options.length - 1;
    onChange(options[nextIndex].value);
    refs.current[nextIndex]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        gap: 2,
        padding: 3,
        border: "1px solid var(--color-border-default)",
        borderRadius: 9,
        background: "var(--color-surface-raised)",
      }}
    >
      {options.map((option, index) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            className="view-tab"
            data-active={selected ? "true" : undefined}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            style={{ minHeight: 44, padding: "0 12px" }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function MultiSelect({
  label,
  summary,
  options,
  selected,
  onToggle,
  actions,
}: {
  label: string;
  summary: string;
  options: SimpleOption[];
  selected: Set<string>;
  onToggle: (id: string, checked: boolean) => void;
  actions?: ReactNode;
}) {
  return (
    <details style={{ position: "relative", minWidth: 0 }}>
      <summary
        className="state-select"
        title={`${label}: ${summary}`}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          minHeight: 44,
          padding: "0 10px",
          cursor: "pointer",
          listStyle: "none",
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {label}: {summary}
        </span>
        <ChevronDown size={13} aria-hidden="true" style={{ flex: "none" }} />
      </summary>
      <div
        style={{
          marginTop: 6,
          border: "1px solid var(--color-border-default)",
          borderRadius: 8,
          background: "var(--color-surface-raised)",
          padding: 8,
          display: "flex",
          flexDirection: "column",
          gap: 2,
          maxHeight: 240,
          overflowY: "auto",
          boxShadow: "0 8px 20px rgba(0,0,0,.12)",
        }}
      >
        {actions ? (
          <div className="row" style={{ gap: 8, marginBottom: 4 }}>
            {actions}
          </div>
        ) : null}
        {options.length === 0 ? (
          <span className="muted">No options available</span>
        ) : (
          options.map((option) => (
            <label
              key={option.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                minHeight: 44,
                fontSize: 12,
                cursor: "pointer",
                color: "var(--color-text-body)",
              }}
            >
              <input
                type="checkbox"
                checked={selected.has(option.id)}
                onChange={(event) => onToggle(option.id, event.target.checked)}
                style={{ width: 18, height: 18, flex: "none" }}
              />
              {option.color ? (
                <span
                  aria-hidden="true"
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 99,
                    background: option.color,
                    border: "1px solid var(--color-border-default)",
                    flex: "none",
                  }}
                />
              ) : null}
              <span style={{ overflowWrap: "anywhere" }}>{option.label}</span>
            </label>
          ))
        )}
      </div>
    </details>
  );
}

function summarizeSelected(options: SimpleOption[], selected: Set<string>, emptyLabel = "All"): string {
  if (options.length === 0) return emptyLabel;
  if (selected.size === 0) return emptyLabel;
  if (selected.size === options.length) return "All";
  if (selected.size <= 2) {
    return options
      .filter((option) => selected.has(option.id))
      .map((option) => option.label)
      .join(", ");
  }
  return `${selected.size} selected`;
}

function FilterControls({
  idPrefix,
  filters,
  statusOptions,
  selectedStatusIds,
  assigneeOptions,
  reporterOptions,
  qaEngineerOptions,
  tagOptions,
  ticketTypeOptions,
  priorityOptions,
  customDraft,
  customError,
  periodSelectRef,
  onPeriodChange,
  onCustomDraftChange,
  onDateBasisChange,
  onStatusToggle,
  onStatusesMode,
  onListToggle,
}: {
  idPrefix: string;
  filters: ReportFilters;
  statusOptions: StatusFilterOption[];
  selectedStatusIds: Set<string>;
  assigneeOptions: SimpleOption[];
  reporterOptions: SimpleOption[];
  qaEngineerOptions: SimpleOption[];
  tagOptions: SimpleOption[];
  ticketTypeOptions: SimpleOption[];
  priorityOptions: SimpleOption[];
  customDraft: { start: string; end: string };
  customError: string | null;
  periodSelectRef?: RefObject<HTMLSelectElement | null>;
  onPeriodChange: (preset: PeriodPreset) => void;
  onCustomDraftChange: (next: { start: string; end: string }) => void;
  onDateBasisChange: (basis: DateBasis) => void;
  onStatusToggle: (id: string, checked: boolean) => void;
  onStatusesMode: (mode: "default" | "all") => void;
  onListToggle: (
    key: "assignees" | "reporters" | "qaEngineers" | "tags" | "ticketTypes" | "priorities",
    id: string,
    checked: boolean
  ) => void;
}) {
  const statusSummary =
    filters.statuses === "all"
      ? "All"
      : filters.statuses === "default"
        ? selectedStatusIds.size === 0
          ? "None"
          : selectedStatusIds.size <= 2
            ? statusOptions
                .filter((option) => selectedStatusIds.has(option.id))
                .map((option) => option.label)
                .join(", ")
            : `${selectedStatusIds.size} selected`
        : summarizeSelected(statusOptions, selectedStatusIds, "None");

  return (
    <div className="report-filter-grid">
      <label className="report-field">
        <span>Period</span>
        <select
          ref={periodSelectRef}
          className="state-select"
          aria-label="Period"
          value={filters.period}
          onChange={(event) => onPeriodChange(event.target.value as PeriodPreset)}
          style={{ minHeight: 44, width: "100%" }}
        >
          {PERIOD_PRESET_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      {filters.period === "custom" ? (
        <>
          <label className="report-field">
            <span>Custom start date</span>
            <input
              type="date"
              className="state-select"
              aria-label="Custom start date"
              value={customDraft.start}
              onChange={(event) => onCustomDraftChange({ start: event.target.value, end: customDraft.end })}
              style={{ minHeight: 44, width: "100%" }}
            />
          </label>
          <label className="report-field">
            <span>Custom end date</span>
            <input
              type="date"
              className="state-select"
              aria-label="Custom end date"
              aria-invalid={customError ? true : undefined}
              aria-describedby={customError ? `${idPrefix}-custom-error` : undefined}
              value={customDraft.end}
              onChange={(event) => onCustomDraftChange({ start: customDraft.start, end: event.target.value })}
              style={{ minHeight: 44, width: "100%" }}
            />
          </label>
        </>
      ) : null}

      <div className="report-field">
        <span>Date basis</span>
        <SegmentedControl<DateBasis>
          label="Date basis"
          value={filters.dateBasis}
          onChange={onDateBasisChange}
          options={[
            { value: "status_entry", label: DATE_BASIS_LABELS.status_entry },
            { value: "created", label: DATE_BASIS_LABELS.created },
          ]}
        />
      </div>

      <MultiSelect
        label="Statuses"
        summary={statusSummary}
        options={statusOptions}
        selected={selectedStatusIds}
        onToggle={onStatusToggle}
        actions={
          <>
            <button
              type="button"
              className="link-btn"
              onClick={() => onStatusesMode("default")}
              style={{ minHeight: 44 }}
            >
              Completed statuses
            </button>
            <button type="button" className="link-btn" onClick={() => onStatusesMode("all")} style={{ minHeight: 44 }}>
              All statuses
            </button>
          </>
        }
      />

      <MultiSelect
        label="Assignees"
        summary={summarizeSelected(assigneeOptions, new Set(filters.assignees))}
        options={assigneeOptions}
        selected={new Set(filters.assignees)}
        onToggle={(id, checked) => onListToggle("assignees", id, checked)}
      />
      <MultiSelect
        label="Reporters"
        summary={summarizeSelected(reporterOptions, new Set(filters.reporters))}
        options={reporterOptions}
        selected={new Set(filters.reporters)}
        onToggle={(id, checked) => onListToggle("reporters", id, checked)}
      />
      <MultiSelect
        label="QA engineers"
        summary={summarizeSelected(qaEngineerOptions, new Set(filters.qaEngineers))}
        options={qaEngineerOptions}
        selected={new Set(filters.qaEngineers)}
        onToggle={(id, checked) => onListToggle("qaEngineers", id, checked)}
      />
      <MultiSelect
        label="Tags"
        summary={summarizeSelected(tagOptions, new Set(filters.tags))}
        options={tagOptions}
        selected={new Set(filters.tags)}
        onToggle={(id, checked) => onListToggle("tags", id, checked)}
      />
      <MultiSelect
        label="Work item types"
        summary={summarizeSelected(ticketTypeOptions, new Set(filters.ticketTypes))}
        options={ticketTypeOptions}
        selected={new Set(filters.ticketTypes)}
        onToggle={(id, checked) => onListToggle("ticketTypes", id, checked)}
      />
      <MultiSelect
        label="Priorities"
        summary={summarizeSelected(priorityOptions, new Set(filters.priorities))}
        options={priorityOptions}
        selected={new Set(filters.priorities)}
        onToggle={(id, checked) => onListToggle("priorities", id, checked)}
      />
      {customError ? (
        <p
          id={`${idPrefix}-custom-error`}
          role="alert"
          style={{ margin: 0, fontSize: 12, color: "var(--color-error)", gridColumn: "1 / -1" }}
        >
          {customError}
        </p>
      ) : null}
    </div>
  );
}

function FilterSheet({
  open,
  onClose,
  triggerRef,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;

    const focusables = (): HTMLElement[] => {
      if (!panel) return [];
      return Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null);
    };

    const timer = window.setTimeout(() => {
      const list = focusables();
      (list[0] ?? panel)?.focus();
    }, 0);

    const onDocumentKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", onDocumentKey);

    const onPanelKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const list = focusables();
      if (list.length === 0) {
        event.preventDefault();
        return;
      }
      const current = document.activeElement as HTMLElement | null;
      const index = current ? list.indexOf(current) : -1;
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          list[list.length - 1].focus();
        }
      } else if (index === list.length - 1 || index === -1) {
        event.preventDefault();
        list[0].focus();
      }
    };

    panel?.addEventListener("keydown", onPanelKeyDown as unknown as EventListener);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onDocumentKey);
      panel?.removeEventListener("keydown", onPanelKeyDown as unknown as EventListener);
      triggerRef.current?.focus();
    };
  }, [open, triggerRef]);

  if (!open) return null;
  return (
    <div
      className="sheet-scrim"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="sheet-panel report-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-filters-title"
        ref={panelRef}
        tabIndex={-1}
      >
        <div className="sheet-head">
          <h2 id="report-filters-title" style={{ margin: 0, fontSize: 16, color: "var(--color-text-heading)" }}>
            Filters
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close"
            style={{ marginLeft: "auto", minHeight: 44, minWidth: 44 }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer ? <div className="sheet-foot report-sheet-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

function ChartBar({
  datum,
  max,
  partial,
  active,
  setActive,
  tooltipId,
}: {
  datum: ChartDatum;
  max: number;
  partial: boolean;
  active: boolean;
  setActive: (key: string | null) => void;
  tooltipId: string;
}) {
  const height = datum.value > 0 ? Math.max(6, (datum.value / max) * 120) : 2;
  return (
    <button
      type="button"
      aria-label={`${datum.label}${datum.sublabel ? `, ${datum.sublabel}` : ""}: ${datum.displayValue}${datum.detail ? `, ${datum.detail}` : ""}`}
      aria-describedby={active ? tooltipId : undefined}
      onMouseEnter={() => setActive(datum.key)}
      onMouseLeave={() => setActive(null)}
      onFocus={() => setActive(datum.key)}
      onBlur={() => setActive(null)}
      onClick={() => setActive(active ? null : datum.key)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setActive(null);
      }}
      style={{
        border: 0,
        background: "transparent",
        padding: 0,
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 4,
        minWidth: 52,
        flex: "1 1 0",
        minHeight: 190,
        color: "var(--color-text-body)",
      }}
    >
      <span
        aria-hidden="true"
        style={{ fontSize: 10, color: "var(--color-text-muted)", fontVariantNumeric: "tabular-nums" }}
      >
        {datum.displayValue}
      </span>
      <span
        aria-hidden="true"
        style={{
          width: "100%",
          maxWidth: 64,
          height,
          borderRadius: "6px 6px 2px 2px",
          background: datum.pattern
            ? "repeating-linear-gradient(45deg, var(--color-brand-500), var(--color-brand-500) 5px, color-mix(in srgb, var(--color-brand-500) 45%, var(--color-surface-raised)) 5px, color-mix(in srgb, var(--color-brand-500) 45%, var(--color-surface-raised)) 10px)"
            : "var(--color-brand-500)",
          border: "1px solid var(--color-border-default)",
          opacity: partial ? 0.82 : 1,
        }}
      />
      <span
        aria-hidden="true"
        style={{ fontSize: 10, textAlign: "center", overflowWrap: "anywhere", lineHeight: 1.2, maxWidth: 92 }}
      >
        {datum.label}
      </span>
      {datum.sublabel ? (
        <span
          aria-hidden="true"
          style={{ fontSize: 9, textAlign: "center", color: "var(--color-text-muted)", lineHeight: 1.1 }}
        >
          {datum.sublabel}
        </span>
      ) : null}
      {datum.note ? (
        <span
          aria-hidden="true"
          style={{ fontSize: 9, textAlign: "center", color: "var(--color-text-muted)", lineHeight: 1.1 }}
        >
          {datum.note}
        </span>
      ) : null}
    </button>
  );
}

interface ChartDatum {
  key: string;
  label: string;
  sublabel?: string;
  value: number;
  displayValue: string;
  detail?: string;
  note?: string;
  pattern?: boolean;
}

function BarChart({
  chartId,
  title,
  summary,
  ariaLabel,
  data,
  tableId,
  partial,
}: {
  chartId: string;
  title: string;
  summary: string;
  ariaLabel: string;
  data: ChartDatum[];
  tableId: string;
  partial: boolean;
}) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const summaryId = `${chartId}-summary`;
  const tooltipId = `${chartId}-tooltip`;
  const max = Math.max(1, ...data.map((datum) => datum.value));
  const active = data.find((datum) => datum.key === activeKey) ?? null;
  return (
    <figure
      id={chartId}
      aria-describedby={`${summaryId} ${tableId}`}
      style={{ margin: 0, display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}
    >
      <div>
        <h2 className="card-title">
          <BarChart3 size={15} aria-hidden="true" /> {title}
        </h2>
        <p className="card-sub" id={summaryId}>
          {summary}
        </p>
      </div>
      <div
        role="group"
        aria-label={ariaLabel}
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 8,
          padding: "8px 2px 0",
          overflowX: "auto",
          maxWidth: "100%",
          borderBottom: "1px solid var(--color-border-default)",
        }}
      >
        {data.map((datum) => (
          <ChartBar
            key={datum.key}
            datum={datum}
            max={max}
            partial={partial}
            active={activeKey === datum.key}
            setActive={setActiveKey}
            tooltipId={tooltipId}
          />
        ))}
      </div>
      <div id={tooltipId} role="tooltip" style={{ minHeight: 20, fontSize: 12, color: "var(--color-text-body)" }}>
        {active ? (
          <span>
            <strong>{active.label}</strong>: {active.displayValue}
            {active.detail ? ` · ${active.detail}` : ""}
          </span>
        ) : (
          <span className="muted">Hover or focus a bar for details.</span>
        )}
      </div>
    </figure>
  );
}

function ReportTable({
  tableId,
  caption,
  columns,
  rows,
  totalRow,
  note,
  describedByChart,
  minWidth = 480,
}: {
  tableId: string;
  caption: string;
  columns: Array<{ key: string; label: string; numeric?: boolean }>;
  rows: Array<{ key: string; cells: Record<string, ReactNode> }>;
  totalRow?: { cells: Record<string, ReactNode> } | null;
  note?: ReactNode;
  describedByChart?: string;
  minWidth?: number;
}) {
  const captionId = `${tableId}-caption`;
  return (
    <div
      className="table-wrap"
      id={tableId}
      role="region"
      aria-labelledby={captionId}
      aria-describedby={describedByChart}
      tabIndex={0}
      style={{ overflowX: "auto", maxWidth: "100%" }}
    >
      <table className="wi-table" style={{ minWidth }}>
        <caption
          id={captionId}
          style={{
            captionSide: "top",
            textAlign: "left",
            padding: "10px 12px",
            fontSize: 12,
            fontWeight: 600,
            color: "var(--color-text-body)",
          }}
        >
          {caption}
        </caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" style={{ textAlign: column.numeric ? "right" : "left" }}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              {columns.map((column, index) =>
                index === 0 ? (
                  <th
                    key={column.key}
                    scope="row"
                    style={{ fontWeight: 500, textAlign: "left", overflowWrap: "anywhere" }}
                  >
                    {row.cells[column.key]}
                  </th>
                ) : (
                  <td
                    key={column.key}
                    style={{
                      textAlign: column.numeric ? "right" : "left",
                      fontVariantNumeric: column.numeric ? "tabular-nums" : undefined,
                    }}
                  >
                    {row.cells[column.key]}
                  </td>
                )
              )}
            </tr>
          ))}
          {totalRow ? (
            <tr style={{ background: "var(--color-surface-sunken)" }}>
              {columns.map((column, index) =>
                index === 0 ? (
                  <th key={column.key} scope="row" style={{ fontWeight: 700, textAlign: "left" }}>
                    {totalRow.cells[column.key]}
                  </th>
                ) : (
                  <td
                    key={column.key}
                    style={{
                      textAlign: column.numeric ? "right" : "left",
                      fontWeight: 700,
                      fontVariantNumeric: column.numeric ? "tabular-nums" : undefined,
                    }}
                  >
                    {totalRow.cells[column.key]}
                  </td>
                )
              )}
            </tr>
          ) : null}
        </tbody>
      </table>
      {note ? (
        <p className="muted" style={{ padding: "8px 12px", margin: 0 }}>
          {note}
        </p>
      ) : null}
    </div>
  );
}

function StatCard({ label, value, help }: { label: string; value: string; help?: string }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
      </div>
      <strong className="stat-value" style={{ fontSize: 24 }}>
        {value}
      </strong>
      {help ? <span className="muted">{help}</span> : null}
    </div>
  );
}

const SR_ONLY: React.CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
};

function EmptyStatePanel({
  title,
  description,
  children,
  refEl,
}: {
  title: string;
  description: string;
  children?: ReactNode;
  refEl?: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <section className="card stack" role="status" style={{ alignItems: "flex-start", gap: 10 }}>
      <h2 ref={refEl} tabIndex={-1} style={{ margin: 0, fontSize: 16, color: "var(--color-text-heading)" }}>
        {title}
      </h2>
      <p className="muted" style={{ margin: 0, maxWidth: "70ch", lineHeight: 1.5 }}>
        {description}
      </p>
      {children ? (
        <div className="row" style={{ gap: 8 }}>
          {children}
        </div>
      ) : null}
    </section>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────

type EmptyKind = "none" | "no_cycles" | "permission" | "first_use" | "default_filter" | "filtered" | "period";

interface PageError {
  kind: "generic" | "timezone" | "session" | "access" | "timeout";
  message: string;
}

type LoadMode = "initial" | "refresh" | "retry" | "reconnect";

type AnnounceIntent = "initial" | "refresh" | "view" | "metric" | "dimension" | "filters" | "reset" | "clear";

interface ScopedDataset {
  scopeKey: string;
  data: ReportDataset;
}

function snapshotKeyFor(slug: string, projectId: string | null): string {
  return `plane-v2:reports:${slug}:${projectId ? `project:${projectId}` : "global"}`;
}

function readSnapshot(slug: string, projectId: string | null): ReportDataset | null {
  try {
    const raw = window.sessionStorage.getItem(snapshotKeyFor(slug, projectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ReportDataset;
    if (!parsed || !Array.isArray(parsed.projects) || typeof parsed.loadedAt !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSnapshot(slug: string, projectId: string | null, dataset: ReportDataset): void {
  try {
    window.sessionStorage.setItem(snapshotKeyFor(slug, projectId), JSON.stringify(dataset));
  } catch {
    /* storage full or unavailable */
  }
}

function clearSnapshot(slug: string, projectId: string | null): void {
  try {
    window.sessionStorage.removeItem(snapshotKeyFor(slug, projectId));
  } catch {
    /* ignore */
  }
}

function filtersFingerprint(filters: ReportFilters): string {
  return JSON.stringify({
    period: filters.period,
    start: filters.customStart,
    end: filters.customEnd,
    dateBasis: filters.dateBasis,
    statuses: filters.statuses,
    assignees: filters.assignees,
    reporters: filters.reporters,
    qaEngineers: filters.qaEngineers,
    tags: filters.tags,
    ticketTypes: filters.ticketTypes,
    priorities: filters.priorities,
    metric: filters.metric,
    velocityView: filters.velocityView,
    distributionDimension: filters.distributionDimension,
  });
}

function sanitizeFilterIds(
  candidate: ReportFilters,
  ids: {
    statusIds: Set<string>;
    tagIds: Set<string>;
    typeIds: Set<string>;
    assigneeIds: Set<string>;
    reporterIds: Set<string>;
    qaEngineerIds: Set<string>;
    priorityIds: Set<string>;
  }
): { next: ReportFilters; changed: boolean } {
  let changed = false;
  const next: ReportFilters = { ...candidate };
  if (Array.isArray(candidate.statuses)) {
    const kept = candidate.statuses.filter((id) => ids.statusIds.has(id));
    if (kept.length !== candidate.statuses.length || kept.length === 0) {
      changed = true;
      next.statuses = kept.length ? kept : "default";
    }
  }
  if (candidate.assignees.length) {
    const kept = candidate.assignees.filter((id) => ids.assigneeIds.has(id));
    if (kept.length !== candidate.assignees.length) {
      changed = true;
      next.assignees = kept;
    }
  }
  if (candidate.reporters.length) {
    const kept = candidate.reporters.filter((id) => ids.reporterIds.has(id));
    if (kept.length !== candidate.reporters.length) {
      changed = true;
      next.reporters = kept;
    }
  }
  if (candidate.qaEngineers.length) {
    const kept = candidate.qaEngineers.filter((id) => ids.qaEngineerIds.has(id));
    if (kept.length !== candidate.qaEngineers.length) {
      changed = true;
      next.qaEngineers = kept;
    }
  }
  if (candidate.tags.length) {
    const kept = candidate.tags.filter((id) => ids.tagIds.has(id));
    if (kept.length !== candidate.tags.length) {
      changed = true;
      next.tags = kept;
    }
  }
  if (candidate.ticketTypes.length) {
    const kept = candidate.ticketTypes.filter((id) => ids.typeIds.has(id));
    if (kept.length !== candidate.ticketTypes.length) {
      changed = true;
      next.ticketTypes = kept;
    }
  }
  if (candidate.priorities.length) {
    const kept = candidate.priorities.filter((id) => ids.priorityIds.has(id));
    if (kept.length !== candidate.priorities.length) {
      changed = true;
      next.priorities = kept;
    }
  }
  return { next, changed };
}

function isAbortableStatus(err: unknown): number | null {
  const status = (err as { status?: number } | null)?.status;
  return typeof status === "number" ? status : null;
}

function isTimeoutError(err: unknown): boolean {
  return Boolean((err as { __reportTimeout?: boolean } | null)?.__reportTimeout);
}

export function ReportsPage() {
  const { path, navigate, previewState, setPreviewState } = useApp();
  const { workspace, projects, members, membersById, refresh: refreshWorkspace, signOut } = usePlane();
  const reportScope = useMemo(() => parseReportScope(path), [path]);
  const projectId = reportScope.projectId;
  const reportKind: ReportKind = reportScope.kind;
  const scopeKey = projectId ? `project:${projectId}` : "global";
  const scopedProject = useMemo(
    () => (projectId ? (projects.find((project) => project.id === projectId) ?? null) : null),
    [projectId, projects]
  );
  const scopedProjects = useMemo(
    () => (projectId ? (scopedProject ? [scopedProject] : []) : projects),
    [projectId, scopedProject, projects]
  );
  const reportPaths = useMemo(() => reportPathsFor(projectId), [projectId]);
  const tz = workspace?.timezone ?? "";
  const tzValid = isValidTimeZone(tz);

  const initialParsed = useMemo(() => parseReportQuery(path), []);
  const [appliedFilters, setAppliedFilters] = useState<ReportFilters>(() => ({ ...initialParsed.filters }));
  const [draftFilters, setDraftFilters] = useState<ReportFilters>(() => ({ ...initialParsed.filters }));
  const [customDraft, setCustomDraft] = useState<{ start: string; end: string }>(() => ({
    start: initialParsed.filters.customStart,
    end: initialParsed.filters.customEnd,
  }));
  const [customError, setCustomError] = useState<string | null>(null);
  const [retiredNotice, setRetiredNotice] = useState<string | null>(initialParsed.retiredNotice);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersTriggerRef = useRef<HTMLButtonElement | null>(null);
  const desktopPeriodRef = useRef<HTMLSelectElement | null>(null);
  const sheetPeriodRef = useRef<HTMLSelectElement | null>(null);

  const appliedAddressRef = useRef<string>(`${path.split("?")[0]}|${initialParsed.rawQuery}`);
  const needsValidationRef = useRef<boolean>(initialParsed.hadFilterValues);

  const [datasetState, setDatasetState] = useState<ScopedDataset | null>(null);
  const datasetRef = useRef<ScopedDataset | null>(null);
  const dataset = datasetState && datasetState.scopeKey === scopeKey ? datasetState.data : null;
  const currentDataset = useCallback((): ReportDataset | null => {
    const entry = datasetRef.current;
    return entry && entry.scopeKey === scopeKey ? entry.data : null;
  }, [scopeKey]);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [errorState, setErrorState] = useState<{ scopeKey: string; error: PageError } | null>(null);
  const error = errorState && errorState.scopeKey === scopeKey ? errorState.error : null;
  const setError = useCallback(
    (next: PageError | null) => {
      setErrorState(next ? { scopeKey, error: next } : null);
    },
    [scopeKey]
  );
  const [stale, setStale] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [offline, setOffline] = useState<boolean>(() => (typeof navigator !== "undefined" ? !navigator.onLine : false));
  const [clockNow, setClockNow] = useState(() => new Date());
  const [politeMessage, setPoliteMessage] = useState<{ id: number; text: string } | null>(null);
  const [alertMessage, setAlertMessage] = useState<{ id: number; text: string } | null>(null);
  const messageIdRef = useRef(0);
  const requestSeqRef = useRef(0);
  const loadKeyRef = useRef<string>("");
  const announceIntentRef = useRef<AnnounceIntent | null>(null);
  const lastRetryTriggerRef = useRef<HTMLElement | null>(null);
  const pageErrorHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const cycleErrorHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const offlineHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const prevProjectsKeyRef = useRef<{ scopeKey: string; projectsKey: string } | null>(null);
  const announcedCycleErrorRef = useRef<string>("");
  const announcedPermissionRef = useRef<string>("");
  const announcedPreviewEmptyRef = useRef<boolean>(false);

  const announcePolite = useCallback((text: string) => {
    if (!text) return;
    messageIdRef.current += 1;
    setPoliteMessage({ id: messageIdRef.current, text });
  }, []);

  const announceAlert = useCallback((text: string) => {
    if (!text) return;
    messageIdRef.current += 1;
    setAlertMessage({ id: messageIdRef.current, text });
  }, []);

  useEffect(() => {
    if (initialParsed.notices.length) announcePolite(initialParsed.notices[initialParsed.notices.length - 1]);
    if (initialParsed.retiredNotice) announcePolite(initialParsed.retiredNotice);
    // Initial address notices only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.title = projectId
      ? `${REPORT_TITLES[reportKind]} · ${scopedProject?.name ?? "Project report"} · Gyro`
      : `${REPORT_TITLES[reportKind]} · Reports · Gyro`;
  }, [reportKind, projectId, scopedProject]);

  // Parse address changes (report tab navigation, scope switch, back/forward).
  useEffect(() => {
    const parsed = parseReportQuery(path);
    const address = `${path.split("?")[0]}|${parsed.rawQuery}`;
    if (appliedAddressRef.current === address) return;
    appliedAddressRef.current = address;
    setAppliedFilters({ ...parsed.filters });
    setDraftFilters({ ...parsed.filters });
    setCustomDraft({ start: parsed.filters.customStart, end: parsed.filters.customEnd });
    setCustomError(null);
    needsValidationRef.current = parsed.hadFilterValues;
    setRetiredNotice(parsed.retiredNotice);
    if (parsed.notices.length) announcePolite(parsed.notices[parsed.notices.length - 1]);
  }, [path, announcePolite]);

  const memberNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const entry of members) map[entry.member.id] = memberName(entry, "Unknown member");
    for (const [id, entry] of Object.entries(membersById)) {
      if (!map[id]) map[id] = memberName(entry, "Unknown member");
    }
    return map;
  }, [members, membersById]);

  const appliedFingerprint = useMemo(() => filtersFingerprint(appliedFilters), [appliedFilters]);
  const draftFingerprint = useMemo(() => filtersFingerprint(draftFilters), [draftFilters]);
  const hasUnappliedChanges = appliedFingerprint !== draftFingerprint;

  // Keep the address in sync with the applied filter state only.
  useEffect(() => {
    const qs = serializeReportQuery(appliedFilters);
    let finalQuery = qs;
    if (retiredNotice) {
      const params = new URLSearchParams(finalQuery);
      if (!params.get("notice")) {
        params.set(
          "notice",
          retiredNotice === RETIRED_VIEW_NOTICES.state_distribution ? "state_distribution" : "created_vs_resolved"
        );
        finalQuery = params.toString();
      }
    }
    const base = reportPaths[reportKind];
    const nextPath = `${base}${finalQuery ? `?${finalQuery}` : ""}`;
    const currentHash = window.location.hash.replace(/^#/, "");
    if (currentHash !== nextPath) {
      try {
        window.history.replaceState(null, "", `/#${nextPath}`);
      } catch {
        /* ignore history errors */
      }
    }
  }, [appliedFingerprint, appliedFilters, reportKind, retiredNotice, reportPaths]);

  const projectsKey = useMemo(() => scopedProjects.map((project) => project.id).join(","), [scopedProjects]);

  // Restore any retained snapshot for offline/reload protection, only when it
  // matches the current accessible project scope.
  useEffect(() => {
    if (!workspace?.slug) return;
    const cached = readSnapshot(workspace.slug, projectId);
    if (!cached) return;
    const cachedIds = cached.projects
      .map((entry) => entry.project?.id)
      .filter(Boolean)
      .toSorted()
      .join(",");
    const currentIds = scopedProjects
      .map((project) => project.id)
      .toSorted()
      .join(",");
    if (cachedIds !== currentIds) {
      clearSnapshot(workspace.slug, projectId);
      return;
    }
    datasetRef.current = { scopeKey, data: cached };
    setDatasetState((previous) => (previous && previous.scopeKey === scopeKey ? previous : { scopeKey, data: cached }));
    setStale(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace?.slug, projectId, scopeKey, projectsKey]);

  const loadDataset = useCallback(
    async (mode: LoadMode) => {
      if (!workspace?.slug || !tzValid || scopedProjects.length === 0) return;
      const existing = currentDataset();
      setError(null);

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setOffline(true);
        setLoading(false);
        setReady(true);
        if (existing) {
          setStale(true);
          announcePolite(
            `You are offline. Showing data as of ${formatClockInTimeZone(existing.loadedAt, workspace.timezone ?? "UTC")}. Reconnect or retry.`
          );
        } else {
          announcePolite("You are offline. No saved report data is available. Reconnect or retry.");
        }
        return;
      }

      const seq = requestSeqRef.current + 1;
      requestSeqRef.current = seq;
      setLoading(true);
      setRefreshError(null);
      setOffline(false);
      if (mode === "initial" && !existing) announcePolite("Loading report.");

      try {
        let timer: number | undefined;
        const timeoutPromise = new Promise<ReportDataset>((_, reject) => {
          timer = window.setTimeout(() => {
            const timeoutError = new Error("Report took too long to load. Retry.");
            (timeoutError as Error & { __reportTimeout?: boolean }).__reportTimeout = true;
            reject(timeoutError);
          }, 30_000);
        });
        const result = await Promise.race([loadReportDataset(workspace.slug, scopedProjects, true), timeoutPromise]);
        if (timer) window.clearTimeout(timer);
        if (seq !== requestSeqRef.current) return;

        datasetRef.current = { scopeKey, data: result };
        setDatasetState({ scopeKey, data: result });
        setClockNow(new Date());
        setLoading(false);
        setReady(true);
        setError(null);
        setStale(false);
        setRefreshError(null);
        setOffline(false);
        writeSnapshot(workspace.slug, projectId, result);
        announceIntentRef.current = mode === "initial" ? "initial" : "refresh";
        if (result.partial) {
          announceAlert(
            "Some report data could not load. Partial results are marked and affected totals are withheld."
          );
        }
        if (mode === "retry" && lastRetryTriggerRef.current?.isConnected) {
          const target = lastRetryTriggerRef.current;
          window.setTimeout(() => {
            try {
              target.focus();
            } catch {
              /* ignore */
            }
          }, 0);
        }
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setLoading(false);
        setReady(true);
        const status = isAbortableStatus(err);
        const timedOut = isTimeoutError(err);
        const message = timedOut
          ? "Report took too long to load. Retry."
          : err instanceof Error
            ? err.message
            : "Report could not load. Retry.";

        if (status === 401) {
          datasetRef.current = null;
          setDatasetState(null);
          clearSnapshot(workspace.slug, projectId);
          setStale(false);
          const pageError: PageError = { kind: "session", message: "Your session expired. Sign in to continue." };
          setError(pageError);
          announceAlert("Your session expired. Sign in to continue.");
          return;
        }
        if (status === 403) {
          datasetRef.current = null;
          setDatasetState(null);
          clearSnapshot(workspace.slug, projectId);
          setStale(false);
          setError({
            kind: "access",
            message: "Your access to this report changed. Refresh to see accessible projects.",
          });
          announcePolite("Your access changed. Report data has been refreshed.");
          return;
        }

        if (existing) {
          setStale(true);
          setRefreshError(message);
          announceAlert(
            `Refresh failed. Showing data as of ${formatClockInTimeZone(existing.loadedAt, workspace.timezone ?? "UTC")}. Retry.`
          );
          return;
        }

        const pageError: PageError = { kind: timedOut ? "timeout" : "generic", message };
        setError(pageError);
        announceAlert(timedOut ? "Report took too long to load. Retry." : "Report could not load. Retry.");
      }
    },
    [
      workspace?.slug,
      workspace?.timezone,
      tzValid,
      scopedProjects,
      scopeKey,
      projectId,
      currentDataset,
      setError,
      announcePolite,
      announceAlert,
    ]
  );

  // Online/offline listeners.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleOnline = () => {
      setOffline(false);
      if (workspace?.slug && tzValid && scopedProjects.length > 0) {
        void loadDataset("refresh");
      }
    };
    const handleOffline = () => {
      setOffline(true);
      const existing = currentDataset();
      if (existing) {
        setStale(true);
        announcePolite(
          `You are offline. Showing data as of ${formatClockInTimeZone(existing.loadedAt, workspace?.timezone ?? "UTC")}. Reconnect or retry.`
        );
      } else {
        announcePolite("You are offline. No saved report data is available. Reconnect or retry.");
      }
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [
    workspace?.slug,
    workspace?.timezone,
    tzValid,
    scopedProjects.length,
    loadDataset,
    announcePolite,
    currentDataset,
  ]);

  // Initial load / workspace or project-list change.
  useEffect(() => {
    if (!workspace?.slug) return;
    if (!tzValid) {
      requestSeqRef.current += 1;
      setLoading(false);
      setReady(true);
      const pageError: PageError = { kind: "timezone", message: "Workspace timezone is unavailable. Try again." };
      setError(pageError);
      announceAlert("Workspace timezone is unavailable. Try again.");
      return;
    }
    if (scopedProjects.length === 0) {
      requestSeqRef.current += 1;
      setLoading(false);
      setReady(true);
      setError(null);
      return;
    }
    const contextKey = `${workspace.slug}:${tz}:${scopeKey}:${projectsKey}`;
    if (loadKeyRef.current === contextKey) return;
    const previousAccess = prevProjectsKeyRef.current;
    if (previousAccess && previousAccess.scopeKey === scopeKey && previousAccess.projectsKey !== projectsKey) {
      datasetRef.current = null;
      setDatasetState(null);
      clearSnapshot(workspace.slug, projectId);
      announcePolite("Your access changed. Report data has been refreshed.");
    }
    prevProjectsKeyRef.current = { scopeKey, projectsKey };
    loadKeyRef.current = contextKey;
    void loadDataset("initial");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace?.slug, tzValid, tz, scopeKey, projectId, projectsKey, scopedProjects.length]);

  // Retry after timezone becomes valid.
  useEffect(() => {
    if (error?.kind === "timezone" && tzValid && workspace?.slug && scopedProjects.length > 0) {
      setError(null);
      setReady(false);
      loadKeyRef.current = "";
      prevProjectsKeyRef.current = null;
      void loadDataset("retry");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tzValid]);

  // Options derived from accessible data only.
  const statusOptions = useMemo(() => collectStatusOptions(dataset), [dataset]);
  const tagOptions = useMemo(() => collectTagOptions(dataset), [dataset]);
  const ticketTypeOptions = useMemo(() => collectTicketTypeOptions(dataset), [dataset]);
  const assignedIds = useMemo(() => collectAccessibleAssigneeIds(dataset), [dataset]);
  const assigneeOptions = useMemo<SimpleOption[]>(() => {
    return assignedIds
      .map((id) => ({ id, label: memberNames[id] ?? "" }))
      .filter((option) => Boolean(option.label))
      .toSorted((a, b) => a.label.localeCompare(b.label));
  }, [assignedIds, memberNames]);
  const reporterIds = useMemo(() => collectAccessibleReporterIds(dataset), [dataset]);
  const reporterOptions = useMemo<SimpleOption[]>(
    () =>
      reporterIds
        .map((id) => ({ id, label: memberNames[id] ?? "" }))
        .filter((option) => Boolean(option.label))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [reporterIds, memberNames]
  );
  const qaEngineerIds = useMemo(() => collectAccessibleQaEngineerIds(dataset), [dataset]);
  const qaEngineerOptions = useMemo<SimpleOption[]>(
    () =>
      qaEngineerIds
        .map((id) => ({ id, label: memberNames[id] ?? "" }))
        .filter((option) => Boolean(option.label))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [qaEngineerIds, memberNames]
  );
  const priorityOptions = useMemo<SimpleOption[]>(
    () => PRIORITY_VALUES.map((value) => ({ id: value, label: priorityLabel(value) })),
    []
  );
  const selectedStatusIds = useMemo(
    () => resolveSelectedStatusIds(draftFilters, statusOptions),
    [draftFilters, statusOptions]
  );
  const appliedSelectedStatusIds = useMemo(
    () => resolveSelectedStatusIds(appliedFilters, statusOptions),
    [appliedFilters, statusOptions]
  );

  // Validate query-provided filter ids once the dataset options are known.
  useEffect(() => {
    if (!dataset || !needsValidationRef.current) return;
    needsValidationRef.current = false;
    const ids = {
      statusIds: new Set(statusOptions.map((option) => option.id)),
      tagIds: new Set(tagOptions.map((option) => option.id)),
      typeIds: new Set(ticketTypeOptions.map((option) => option.id)),
      assigneeIds: new Set(assigneeOptions.map((option) => option.id)),
      reporterIds: new Set(reporterOptions.map((option) => option.id)),
      qaEngineerIds: new Set(qaEngineerOptions.map((option) => option.id)),
      priorityIds: new Set(priorityOptions.map((option) => option.id)),
    };
    const appliedCheck = sanitizeFilterIds(appliedFilters, ids);
    const draftCheck = sanitizeFilterIds(draftFilters, ids);
    if (appliedCheck.changed) {
      announceIntentRef.current = "filters";
      setAppliedFilters(appliedCheck.next);
      announcePolite(NOTICE_FILTERS_REMOVED);
    }
    if (draftCheck.changed) setDraftFilters(draftCheck.next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, statusOptions, tagOptions, ticketTypeOptions, assigneeOptions, reporterOptions, qaEngineerOptions, priorityOptions]);

  // Report computation (one consistent snapshot per render, bound to applied filters).
  const reportResult = useMemo<SeriesReportResult | DistributionReportResult | null>(() => {
    if (!dataset || !tzValid) return null;
    if (reportKind === "developed") return computeDevelopedReport(dataset, appliedFilters, tz, clockNow);
    if (reportKind === "velocity") {
      return appliedFilters.velocityView === "cycle"
        ? computeVelocityCycleReport(dataset, appliedFilters, tz, clockNow)
        : computeVelocityPeriodReport(dataset, appliedFilters, tz, clockNow);
    }
    return computeDistributionReport(
      dataset,
      appliedFilters,
      tz,
      appliedFilters.distributionDimension,
      memberNames,
      clockNow
    );
  }, [dataset, tzValid, tz, reportKind, appliedFilters, clockNow, memberNames]);

  const isCycleView = reportKind === "velocity" && appliedFilters.velocityView === "cycle";
  const cycleDataFailed = Boolean(isCycleView && dataset && dataset.cyclesFailedCount > 0);
  const withheld = Boolean(dataset?.partial);

  const emptyKind = useMemo<EmptyKind>(() => {
    if (scopedProjects.length === 0) return "permission";
    if (isCycleView && reportResult && reportResult.kind === "velocity-cycle" && reportResult.noDatedCycles) {
      return "no_cycles";
    }
    if (!reportResult) return "none";
    if (reportResult.totalItems > 0) return "none";
    if (reportResult.totalAccessibleIssues === 0) return "first_use";
    if (filtersAreDefaults(appliedFilters)) return "default_filter";
    if (hasNarrowingFilters(appliedFilters)) return "filtered";
    return "period";
  }, [scopedProjects.length, isCycleView, reportResult, appliedFilters]);

  const effectiveEmptyKind: EmptyKind = dataset?.partial ? "none" : emptyKind;

  const summaryForResult = useCallback((result: SeriesReportResult | DistributionReportResult | null): string => {
    if (!result) return "";
    const rangeLabel = formatRangeLabel(result.range);
    if (result.kind === "distribution") {
      return `${pluralize(result.totalItems, "work item")} in ${rangeLabel}`;
    }
    if (result.metric === "points") {
      return `${pluralize(result.totalItems, "work item")}, ${pluralize(result.totalPoints, "point")} in ${rangeLabel}`;
    }
    return `${pluralize(result.totalItems, "work item")} in ${rangeLabel}`;
  }, []);

  const buildCompletionAnnouncement = useCallback(
    (intent: AnnounceIntent): string => {
      const result = reportResult;
      if (!result) return "";
      const rangeLabel = formatRangeLabel(result.range);

      if (isCycleView && result.kind === "velocity-cycle" && result.noDatedCycles) {
        return "No cycles with a start and end date to plot. Switch to By period.";
      }
      if (emptyKind !== "none" && !withheld) {
        switch (emptyKind) {
          case "permission":
            return "You do not have access to report data in this workspace.";
          case "first_use":
            return "No work items yet.";
          case "default_filter":
            return "No work items in the selected period match the default statuses.";
          case "filtered":
            return reportKind === "developed"
              ? "No work items match the current filters."
              : "No work items match the selected filters. Use Clear filters to broaden the range.";
          case "period":
          default:
            return "No work items in this period.";
        }
      }

      const summary = summaryForResult(result);
      const rangeSummary = rangeLabel;
      const metricLabel = METRIC_LABELS[appliedFilters.metric];

      if (intent === "reset") {
        return `Filters reset to defaults. ${summary}.`;
      }
      if (intent === "clear") {
        if (reportKind === "developed") {
          const pointsText =
            result.kind === "distribution" ? pluralize(0, "point") : pluralize(result.totalPoints, "point");
          return `Filters cleared. ${pluralize(result.totalItems, "work item")}, ${pointsText} in ${rangeLabel}.`;
        }
        return `Filters cleared. ${summary}.`;
      }

      if (reportKind === "developed") {
        const series = result.kind === "distribution" ? null : result;
        const points = series ? series.totalPoints : 0;
        const tickets = series ? series.totalTickets : 0;
        const developedMetric = series ? series.metric : appliedFilters.metric;
        const developedResult =
          developedMetric === "points"
            ? `${pluralize(points, "point")} in Developed`
            : `${pluralize(tickets, "work item")} in Developed`;
        if (intent === "refresh") {
          return `Report refreshed. ${summary}.`;
        }
        if (intent === "filters" || intent === "initial" || intent === "metric" || intent === "view") {
          return `Report updated. ${rangeSummary}. ${developedResult}.`;
        }
        return `Report updated. ${rangeSummary}. ${developedResult}.`;
      }

      if (reportKind === "velocity") {
        if (intent === "refresh") return `Report refreshed. ${summary}.`;
        if (intent === "metric") return `Metric: ${metricLabel}. ${summary}.`;
        if (intent === "view" || intent === "initial") {
          return `Velocity view: ${VELOCITY_VIEW_LABELS[appliedFilters.velocityView]}. ${pluralize(result.buckets.length, "bucket")}, ${rangeLabel}.`;
        }
        return `Filters updated. ${summary}.`;
      }

      // Distribution
      if (intent === "refresh") return `Report refreshed. ${summary}.`;
      if (intent === "dimension" || intent === "initial" || intent === "view") {
        return `Distribution: ${DISTRIBUTION_DIMENSION_LABELS[appliedFilters.distributionDimension]}. ${summary}.`;
      }
      return `Filters updated. ${summary}.`;
    },
    [
      reportResult,
      isCycleView,
      emptyKind,
      withheld,
      reportKind,
      appliedFilters.metric,
      appliedFilters.velocityView,
      appliedFilters.distributionDimension,
      summaryForResult,
    ]
  );

  // Announce completion once per latest event.
  useEffect(() => {
    if (loading || !dataset || error || offline || !reportResult || cycleDataFailed) return;
    const intent = announceIntentRef.current;
    if (!intent) return;
    announceIntentRef.current = null;
    const text = buildCompletionAnnouncement(intent);
    if (text) announcePolite(text);
  }, [loading, dataset, error, offline, reportResult, cycleDataFailed, buildCompletionAnnouncement, announcePolite]);

  // Focus management for full-page errors, cycle error, offline empty.
  useEffect(() => {
    if (error && (!dataset || error.kind === "timezone" || error.kind === "session" || error.kind === "access")) {
      window.setTimeout(() => pageErrorHeadingRef.current?.focus(), 0);
    }
  }, [error, dataset]);

  useEffect(() => {
    if (cycleDataFailed) {
      const key = `${dataset?.loadedAt ?? ""}:${appliedFilters.period}:${appliedFilters.dateBasis}`;
      if (announcedCycleErrorRef.current !== key) {
        announcedCycleErrorRef.current = key;
        announceAlert("Report could not load. Retry.");
      }
      window.setTimeout(() => cycleErrorHeadingRef.current?.focus(), 0);
    }
  }, [cycleDataFailed, dataset?.loadedAt, appliedFilters.period, appliedFilters.dateBasis, announceAlert]);

  useEffect(() => {
    if (offline && !dataset && ready) {
      window.setTimeout(() => offlineHeadingRef.current?.focus(), 0);
    }
  }, [offline, dataset, ready]);

  useEffect(() => {
    if (scopedProjects.length === 0 && workspace?.slug && tzValid && ready) {
      const key = `${workspace.slug}:${scopeKey}`;
      if (announcedPermissionRef.current !== key) {
        announcedPermissionRef.current = key;
        announcePolite(
          projectId
            ? "You do not have access to report data in this project."
            : "You do not have access to report data in this workspace."
        );
      }
    }
  }, [scopedProjects.length, projectId, scopeKey, workspace?.slug, tzValid, ready, announcePolite]);

  useEffect(() => {
    if (previewState === "empty" && !announcedPreviewEmptyRef.current) {
      announcedPreviewEmptyRef.current = true;
      announcePolite("No work items in this period.");
    }
    if (previewState !== "empty") announcedPreviewEmptyRef.current = false;
  }, [previewState, announcePolite]);

  // ── Filter handlers ──────────────────────────────────────────────────────

  const applyDraftPatch = useCallback((patch: Partial<ReportFilters>) => {
    setDraftFilters((previous) => ({ ...previous, ...patch }));
  }, []);

  const handlePeriodChange = useCallback(
    (preset: PeriodPreset) => {
      if (preset === "custom") {
        const fallback = tzValid
          ? resolvePeriod(draftFilters.period, draftFilters.customStart, draftFilters.customEnd, tz, clockNow)
          : { start: "", end: "" };
        const start = draftFilters.customStart || customDraft.start || fallback.start;
        const end = draftFilters.customEnd || customDraft.end || fallback.end;
        setCustomDraft({ start, end });
        setCustomError(null);
        applyDraftPatch({ period: "custom", customStart: start, customEnd: end });
        return;
      }
      setCustomDraft({ start: "", end: "" });
      setCustomError(null);
      applyDraftPatch({ period: preset, customStart: "", customEnd: "" });
    },
    [
      applyDraftPatch,
      clockNow,
      customDraft.end,
      customDraft.start,
      draftFilters.customEnd,
      draftFilters.customStart,
      draftFilters.period,
      tz,
      tzValid,
    ]
  );

  const handleCustomDraftChange = useCallback((next: { start: string; end: string }) => {
    setCustomDraft(next);
    setDraftFilters((previous) => ({ ...previous, period: "custom", customStart: next.start, customEnd: next.end }));
    const check = validateCustomRange(next.start, next.end);
    setCustomError(check.valid ? null : (check.message ?? "End date must be on or after start date."));
  }, []);

  const handleDateBasisChange = useCallback(
    (basis: DateBasis) => applyDraftPatch({ dateBasis: basis }),
    [applyDraftPatch]
  );

  const handleStatusToggle = useCallback(
    (id: string, checked: boolean) => {
      const next = new Set(selectedStatusIds);
      if (checked) next.add(id);
      else next.delete(id);
      applyDraftPatch({ statuses: Array.from(next) });
    },
    [applyDraftPatch, selectedStatusIds]
  );

  const handleStatusesMode = useCallback(
    (mode: "default" | "all") => applyDraftPatch({ statuses: mode }),
    [applyDraftPatch]
  );

  const handleListToggle = useCallback(
    (
      key: "assignees" | "reporters" | "qaEngineers" | "tags" | "ticketTypes" | "priorities",
      id: string,
      checked: boolean
    ) => {
      const current = new Set(draftFilters[key]);
      if (checked) current.add(id);
      else current.delete(id);
      applyDraftPatch({ [key]: Array.from(current) } as Partial<ReportFilters>);
    },
    [applyDraftPatch, draftFilters]
  );

  const handleReset = useCallback(() => {
    setCustomDraft({ start: "", end: "" });
    setCustomError(null);
    setDraftFilters(defaultReportFilters());
  }, []);

  const handleClearFilters = useCallback(() => {
    const cleared = {
      statuses: "all" as const,
      assignees: [],
      reporters: [],
      qaEngineers: [],
      tags: [],
      ticketTypes: [],
      priorities: [],
    };
    announceIntentRef.current = "clear";
    setDraftFilters((previous) => ({ ...previous, ...cleared }));
    setAppliedFilters((previous) => ({ ...previous, ...cleared }));
  }, []);

  const handleSwitchToPeriod = useCallback(() => {
    announceIntentRef.current = "view";
    setDraftFilters((previous) => ({ ...previous, velocityView: "period" }));
    setAppliedFilters((previous) => ({ ...previous, velocityView: "period" }));
  }, []);

  const handleVelocityViewChange = useCallback(
    (view: VelocityView) => applyDraftPatch({ velocityView: view }),
    [applyDraftPatch]
  );

  const handleMetricChange = useCallback((metric: Metric) => applyDraftPatch({ metric }), [applyDraftPatch]);

  const handleDimensionChange = useCallback(
    (dimension: DistributionDimension) => applyDraftPatch({ distributionDimension: dimension }),
    [applyDraftPatch]
  );

  const removeChip = useCallback(
    (kind: string, value?: string) => {
      let nextApplied: ReportFilters = { ...appliedFilters };
      let nextDraft: ReportFilters = { ...draftFilters };
      if (kind === "period") {
        setCustomError(null);
        setCustomDraft({ start: "", end: "" });
        nextApplied = { ...nextApplied, period: "last_30_days", customStart: "", customEnd: "" };
        nextDraft = { ...nextDraft, period: "last_30_days", customStart: "", customEnd: "" };
      } else if (kind === "dateBasis") {
        nextApplied = { ...nextApplied, dateBasis: "status_entry" };
        nextDraft = { ...nextDraft, dateBasis: "status_entry" };
      } else if (kind === "statuses-all") {
        nextApplied = { ...nextApplied, statuses: "default" };
        nextDraft = { ...nextDraft, statuses: "default" };
      } else if (kind === "status" && value) {
        const appliedNext = Array.from(appliedSelectedStatusIds).filter((id) => id !== value);
        nextApplied = { ...nextApplied, statuses: appliedNext.length ? appliedNext : "default" };
        if (Array.isArray(draftFilters.statuses)) {
          const draftNext = draftFilters.statuses.filter((id) => id !== value);
          nextDraft = { ...nextDraft, statuses: draftNext.length ? draftNext : "default" };
        }
      } else if (kind === "assignee" && value) {
        nextApplied = { ...nextApplied, assignees: appliedFilters.assignees.filter((id) => id !== value) };
        nextDraft = { ...nextDraft, assignees: draftFilters.assignees.filter((id) => id !== value) };
      } else if (kind === "reporter" && value) {
        nextApplied = { ...nextApplied, reporters: appliedFilters.reporters.filter((id) => id !== value) };
        nextDraft = { ...nextDraft, reporters: draftFilters.reporters.filter((id) => id !== value) };
      } else if (kind === "qaEngineer" && value) {
        nextApplied = { ...nextApplied, qaEngineers: appliedFilters.qaEngineers.filter((id) => id !== value) };
        nextDraft = { ...nextDraft, qaEngineers: draftFilters.qaEngineers.filter((id) => id !== value) };
      } else if (kind === "tag" && value) {
        nextApplied = { ...nextApplied, tags: appliedFilters.tags.filter((id) => id !== value) };
        nextDraft = { ...nextDraft, tags: draftFilters.tags.filter((id) => id !== value) };
      } else if (kind === "ticketType" && value) {
        nextApplied = { ...nextApplied, ticketTypes: appliedFilters.ticketTypes.filter((id) => id !== value) };
        nextDraft = { ...nextDraft, ticketTypes: draftFilters.ticketTypes.filter((id) => id !== value) };
      } else if (kind === "priority" && value) {
        nextApplied = { ...nextApplied, priorities: appliedFilters.priorities.filter((id) => id !== value) };
        nextDraft = { ...nextDraft, priorities: draftFilters.priorities.filter((id) => id !== value) };
      } else if (kind === "metric") {
        nextApplied = { ...nextApplied, metric: "points" };
        nextDraft = { ...nextDraft, metric: "points" };
      } else if (kind === "velocityView") {
        nextApplied = { ...nextApplied, velocityView: "cycle" };
        nextDraft = { ...nextDraft, velocityView: "cycle" };
      } else if (kind === "dimension") {
        nextApplied = { ...nextApplied, distributionDimension: "ticket_type" };
        nextDraft = { ...nextDraft, distributionDimension: "ticket_type" };
      }
      setAppliedFilters(nextApplied);
      setDraftFilters(nextDraft);
    },
    [appliedFilters, appliedSelectedStatusIds, draftFilters]
  );

  const runDisabled = loading || !workspace?.slug || !tzValid || scopedProjects.length === 0;

  const handleRun = useCallback(
    (closeSheet = false) => {
      if (runDisabled) return;
      let next: ReportFilters = { ...draftFilters };
      if (next.period === "custom") {
        const range = {
          start: customDraft.start || next.customStart,
          end: customDraft.end || next.customEnd,
        };
        const check = validateCustomRange(range.start, range.end);
        if (!check.valid) {
          const message = check.message ?? "End date must be on or after start date.";
          setCustomError(message);
          announceAlert(message);
          return;
        }
        next = { ...next, customStart: range.start, customEnd: range.end };
      } else {
        next = { ...next, customStart: "", customEnd: "" };
      }
      setCustomDraft({ start: next.customStart, end: next.customEnd });
      setCustomError(null);
      setDraftFilters(next);
      setAppliedFilters(next);
      announcePolite("Running report.");
      if (closeSheet) setFiltersOpen(false);
      void loadDataset("refresh");
    },
    [announceAlert, announcePolite, customDraft, draftFilters, loadDataset, runDisabled]
  );

  const goReport = useCallback(
    (target: ReportKind) => {
      if (target === reportKind) return;
      const qs = serializeReportQuery(appliedFilters);
      let finalQuery = qs;
      if (retiredNotice) {
        const params = new URLSearchParams(finalQuery);
        if (!params.get("notice")) {
          params.set(
            "notice",
            retiredNotice === RETIRED_VIEW_NOTICES.state_distribution ? "state_distribution" : "created_vs_resolved"
          );
          finalQuery = params.toString();
        }
      }
      announceIntentRef.current = "view";
      navigate(`${reportPaths[target]}${finalQuery ? `?${finalQuery}` : ""}`);
    },
    [appliedFilters, navigate, reportKind, retiredNotice, reportPaths]
  );

  const focusPeriodControl = useCallback(() => {
    const mobile =
      typeof window !== "undefined" && window.matchMedia && window.matchMedia("(max-width: 960px)").matches;
    if (mobile) {
      setFiltersOpen(true);
      window.setTimeout(() => sheetPeriodRef.current?.focus(), 80);
    } else {
      desktopPeriodRef.current?.focus();
    }
  }, []);

  const handleRetry = useCallback(() => {
    lastRetryTriggerRef.current = document.activeElement as HTMLElement | null;
    setPreviewState("ready");
    if (error?.kind === "timezone") {
      void refreshWorkspace();
      announceAlert("Workspace timezone is unavailable. Try again.");
      return;
    }
    if (error?.kind === "session") {
      return;
    }
    if (error?.kind === "access") {
      void refreshWorkspace();
    }
    setError(null);
    void loadDataset("retry");
  }, [announceAlert, error?.kind, loadDataset, refreshWorkspace, setPreviewState, setError]);

  const handleRetryOffline = useCallback(() => {
    lastRetryTriggerRef.current = document.activeElement as HTMLElement | null;
    void loadDataset("refresh");
  }, [loadDataset]);

  const handleSignIn = useCallback(async () => {
    await signOut();
    navigate("/sign-in");
  }, [navigate, signOut]);

  const filterProps = {
    statusOptions,
    selectedStatusIds,
    assigneeOptions,
    reporterOptions,
    qaEngineerOptions,
    tagOptions,
    ticketTypeOptions,
    priorityOptions,
    customDraft,
    customError,
    onPeriodChange: handlePeriodChange,
    onCustomDraftChange: handleCustomDraftChange,
    onDateBasisChange: handleDateBasisChange,
    onStatusToggle: handleStatusToggle,
    onStatusesMode: handleStatusesMode,
    onListToggle: handleListToggle,
  };

  // ── Header / navigation ──────────────────────────────────────────────────

  const scopeDescription = projectId ? "in this project" : "across accessible projects";
  const reportSubtitle =
    reportKind === "developed"
      ? `Completed work items ${scopeDescription}.`
      : reportKind === "velocity"
        ? `Delivery pace by cycle or period ${scopeDescription}.`
        : `Work items grouped by type, assignee, or tags ${scopeDescription}.`;
  const headerEyebrow = [workspace?.name, scopedProject?.name, "Reports"].filter(Boolean).join(" · ");

  const header = (
    <PageHeader eyebrow={headerEyebrow || "Reports"} title={REPORT_TITLES[reportKind]} subtitle={reportSubtitle} />
  );

  const nav = (
    <nav
      aria-label="Reports"
      className="view-tabs"
      style={{ flexWrap: "wrap", alignSelf: "flex-start", maxWidth: "100%" }}
    >
      {(["developed", "velocity", "distribution"] as ReportKind[]).map((kind) => {
        const current = kind === reportKind;
        return (
          <button
            key={kind}
            type="button"
            className="view-tab"
            data-active={current ? "true" : undefined}
            aria-current={current ? "page" : undefined}
            onClick={() => goReport(kind)}
            style={{ minHeight: 44, padding: "0 12px" }}
          >
            {REPORT_TITLES[kind]}
          </button>
        );
      })}
    </nav>
  );

  const liveRegions = (
    <>
      <div style={SR_ONLY} role="status" aria-live="polite" aria-atomic="true">
        {politeMessage ? <span key={politeMessage.id}>{politeMessage.text}</span> : null}
      </div>
      <div style={SR_ONLY} role="alert" aria-live="assertive" aria-atomic="true">
        {alertMessage ? <span key={alertMessage.id}>{alertMessage.text}</span> : null}
      </div>
    </>
  );

  // ── Early states ─────────────────────────────────────────────────────────

  if (
    !workspace ||
    !ready ||
    (loading && !dataset && !error && !offline) ||
    (!dataset && !error && !offline && tzValid && scopedProjects.length > 0)
  ) {
    return (
      <div className="page">
        {header}
        {nav}
        <div role="status" aria-busy="true" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <span className="muted">Loading report.</span>
          <div className="card stack" style={{ gap: 10 }}>
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                style={{
                  height: index === 0 ? 18 : 12,
                  width: `${index === 0 ? 38 : 100 - index * 9}%`,
                  borderRadius: 6,
                  background: "var(--color-surface-sunken)",
                }}
              />
            ))}
          </div>
        </div>
        {liveRegions}
      </div>
    );
  }

  if (error && !dataset) {
    const heading =
      error.kind === "timezone"
        ? "Workspace timezone is unavailable"
        : error.kind === "session"
          ? "Your session expired"
          : error.kind === "access"
            ? "Access changed"
            : error.kind === "timeout"
              ? "Report took too long to load"
              : "Report could not load";
    return (
      <div className="page">
        {header}
        {nav}
        <section className="card stack" role="alert" style={{ alignItems: "flex-start", gap: 10 }}>
          <h2
            ref={pageErrorHeadingRef}
            tabIndex={-1}
            style={{ margin: 0, fontSize: 16, color: "var(--color-text-heading)" }}
          >
            {heading}
          </h2>
          <p className="muted" style={{ margin: 0, maxWidth: "70ch", lineHeight: 1.5 }}>
            {error.kind === "session" ? "Your session expired. Sign in to continue." : error.message}
          </p>
          <div className="row" style={{ gap: 8 }}>
            {error.kind === "session" ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => void handleSignIn()}
                style={{ minHeight: 44 }}
              >
                Sign in
              </button>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleRetry}
                disabled={loading}
                aria-busy={loading ? true : undefined}
                style={{ minHeight: 44 }}
              >
                <RotateCcw size={14} aria-hidden="true" /> Retry
              </button>
            )}
          </div>
        </section>
        {liveRegions}
      </div>
    );
  }

  if (projectId && !scopedProject) {
    return (
      <div className="page">
        {header}
        <EmptyStatePanel
          title="Project report not available"
          description="This project could not be found or you do not have access to it."
        >
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate("/app/projects")}
            style={{ minHeight: 44 }}
          >
            Back to projects
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void refreshWorkspace()}
            style={{ minHeight: 44 }}
          >
            <RefreshCw size={14} aria-hidden="true" /> Refresh accessible projects
          </button>
        </EmptyStatePanel>
        {liveRegions}
      </div>
    );
  }

  if (tzValid && scopedProjects.length === 0) {
    return (
      <div className="page">
        {header}
        {nav}
        <EmptyStatePanel
          title="No accessible projects to report on"
          description="You do not have access to any projects in this workspace. Ask a workspace admin for access."
        >
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void refreshWorkspace()}
            style={{ minHeight: 44 }}
          >
            <RefreshCw size={14} aria-hidden="true" /> Refresh accessible projects
          </button>
        </EmptyStatePanel>
        {liveRegions}
      </div>
    );
  }

  // ── Applied filter chips ─────────────────────────────────────────────────

  const chips: Array<{ key: string; label: string; kind: string; value?: string; color?: string; removable: boolean }> =
    [];
  const periodLabel =
    appliedFilters.period === "custom"
      ? `Custom: ${formatCalendarDateShort(appliedFilters.customStart)} – ${formatCalendarDateShort(appliedFilters.customEnd)}`
      : PERIOD_LABELS[appliedFilters.period];
  chips.push({
    key: "period",
    label: `Period: ${periodLabel}`,
    kind: "period",
    removable: appliedFilters.period !== "last_30_days",
  });
  if (appliedFilters.statuses === "default") {
    chips.push({ key: "statuses", label: "Statuses: Completed statuses", kind: "statuses-default", removable: false });
  } else if (appliedFilters.statuses === "all") {
    chips.push({ key: "statuses", label: "Statuses: All statuses", kind: "statuses-all", removable: true });
  } else if (appliedFilters.statuses.length === 0) {
    chips.push({ key: "statuses", label: "Statuses: None", kind: "statuses-all", removable: true });
  } else {
    for (const id of appliedFilters.statuses) {
      const option = statusOptions.find((entry) => entry.id === id);
      chips.push({
        key: `status:${id}`,
        label: `Status: ${option?.label ?? id}`,
        kind: "status",
        value: id,
        color: option?.color,
        removable: true,
      });
    }
  }
  if (appliedFilters.dateBasis !== "status_entry") {
    chips.push({
      key: "dateBasis",
      label: `Date basis: ${DATE_BASIS_LABELS[appliedFilters.dateBasis]}`,
      kind: "dateBasis",
      removable: true,
    });
  }
  for (const id of appliedFilters.assignees) {
    const option = assigneeOptions.find((entry) => entry.id === id);
    if (option)
      chips.push({
        key: `assignee:${id}`,
        label: `Assignee: ${option.label}`,
        kind: "assignee",
        value: id,
        removable: true,
      });
  }
  for (const id of appliedFilters.reporters) {
    const option = reporterOptions.find((entry) => entry.id === id);
    if (option)
      chips.push({
        key: `reporter:${id}`,
        label: `Reporter: ${option.label}`,
        kind: "reporter",
        value: id,
        removable: true,
      });
  }
  for (const id of appliedFilters.qaEngineers) {
    const option = qaEngineerOptions.find((entry) => entry.id === id);
    if (option)
      chips.push({
        key: `qaEngineer:${id}`,
        label: `QA Engineer: ${option.label}`,
        kind: "qaEngineer",
        value: id,
        removable: true,
      });
  }
  for (const id of appliedFilters.tags) {
    const option = tagOptions.find((entry) => entry.id === id);
    if (option)
      chips.push({
        key: `tag:${id}`,
        label: `Tag: ${option.label}`,
        kind: "tag",
        value: id,
        color: option.color,
        removable: true,
      });
  }
  for (const id of appliedFilters.ticketTypes) {
    const option = ticketTypeOptions.find((entry) => entry.id === id);
    if (option)
      chips.push({
        key: `ticketType:${id}`,
        label: `Work item type: ${option.label}`,
        kind: "ticketType",
        value: id,
        removable: true,
      });
  }
  for (const id of appliedFilters.priorities) {
    chips.push({
      key: `priority:${id}`,
      label: `Priority: ${priorityLabel(id)}`,
      kind: "priority",
      value: id,
      removable: true,
    });
  }
  if (reportKind !== "distribution") {
    chips.push({
      key: "metric",
      label: `Metric: ${METRIC_LABELS[appliedFilters.metric]}`,
      kind: "metric",
      removable: appliedFilters.metric !== "points",
    });
  }
  if (reportKind === "velocity") {
    chips.push({
      key: "velocityView",
      label: `Velocity view: ${VELOCITY_VIEW_LABELS[appliedFilters.velocityView]}`,
      kind: "velocityView",
      removable: appliedFilters.velocityView !== "cycle",
    });
  }
  if (reportKind === "distribution") {
    chips.push({
      key: "distributionDimension",
      label: `Distribution dimension: ${DISTRIBUTION_DIMENSION_LABELS[appliedFilters.distributionDimension]}`,
      kind: "dimension",
      removable: appliedFilters.distributionDimension !== "ticket_type",
    });
  }

  const desktopFilterControls = (
    <FilterControls
      idPrefix="report-desktop"
      {...filterProps}
      filters={draftFilters}
      periodSelectRef={desktopPeriodRef}
    />
  );
  const sheetFilterControls = (
    <FilterControls idPrefix="report-sheet" {...filterProps} filters={draftFilters} periodSelectRef={sheetPeriodRef} />
  );

  const runButton = (closeSheet = false) => (
    <button
      type="button"
      className="btn-primary report-run-btn"
      onClick={() => handleRun(closeSheet)}
      disabled={runDisabled}
      aria-busy={loading ? true : undefined}
      style={{ minHeight: 44 }}
    >
      <Play size={14} aria-hidden="true" /> {loading && dataset ? "Running…" : "Run report"}
    </button>
  );

  const dirtyHint = hasUnappliedChanges ? (
    <p className="report-dirty-hint" role="status">
      Unapplied changes — run report to update.
    </p>
  ) : null;

  // ── Shared controls / notices ────────────────────────────────────────────

  const controls = (
    <section className="card stack report-controls" style={{ gap: 14 }}>
      <div className="desktop-only report-filter-panel">
        <h2 className="card-title" style={{ marginBottom: 10 }}>
          Filters
        </h2>
        {desktopFilterControls}
      </div>

      <div className="report-options">
        <h2 className="card-title" style={{ marginBottom: 8 }}>
          Report options
        </h2>
        <div className="report-options-grid">
          {reportKind === "velocity" ? (
            <div className="report-field">
              <span>Velocity view</span>
              <SegmentedControl<VelocityView>
                label="Velocity view"
                value={draftFilters.velocityView}
                onChange={handleVelocityViewChange}
                options={[
                  { value: "cycle", label: VELOCITY_VIEW_LABELS.cycle },
                  { value: "period", label: VELOCITY_VIEW_LABELS.period },
                ]}
              />
            </div>
          ) : null}
          {reportKind === "distribution" ? (
            <div className="report-field">
              <span>Distribution dimension</span>
              <SegmentedControl<DistributionDimension>
                label="Distribution dimension"
                value={draftFilters.distributionDimension}
                onChange={handleDimensionChange}
                options={[
                  { value: "ticket_type", label: DISTRIBUTION_DIMENSION_LABELS.ticket_type },
                  { value: "assignee", label: DISTRIBUTION_DIMENSION_LABELS.assignee },
                  { value: "tags", label: DISTRIBUTION_DIMENSION_LABELS.tags },
                ]}
              />
            </div>
          ) : null}
          {reportKind !== "distribution" ? (
            <div className="report-field">
              <span>Metric</span>
              <SegmentedControl<Metric>
                label="Metric"
                value={draftFilters.metric}
                onChange={handleMetricChange}
                options={[
                  { value: "points", label: METRIC_LABELS.points },
                  { value: "tickets", label: METRIC_LABELS.tickets },
                ]}
              />
            </div>
          ) : null}
        </div>
      </div>

      <div className="report-action-bar">
        <div className="row" style={{ gap: 8 }}>
          <button
            ref={filtersTriggerRef}
            type="button"
            className="btn-secondary mobile-only"
            onClick={() => setFiltersOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={filtersOpen}
            style={{ minHeight: 44 }}
          >
            <Filter size={14} aria-hidden="true" /> Filters
          </button>
          <button type="button" className="btn-secondary desktop-only" onClick={handleReset} style={{ minHeight: 44 }}>
            <RotateCcw size={14} aria-hidden="true" /> Reset filters
          </button>
          {runButton(false)}
        </div>
        {dirtyHint}
      </div>

      <div className="report-applied">
        <h2 className="card-title" style={{ marginBottom: 8 }}>
          Applied filters
        </h2>
        <div className="report-chips" role="list" aria-label="Applied filters">
          {chips.map((chip) => (
            <span key={chip.key} role="listitem" className="report-chip" title={chip.label}>
              {chip.color ? (
                <span aria-hidden="true" className="report-chip-dot" style={{ background: chip.color }} />
              ) : null}
              <span className="report-chip-label">{chip.label}</span>
              {chip.removable ? (
                <button
                  type="button"
                  className="report-chip-remove"
                  aria-label={`Remove ${chip.label}`}
                  title={`Remove ${chip.label}`}
                  onClick={() => removeChip(chip.kind, chip.value)}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              ) : null}
            </span>
          ))}
        </div>
      </div>
    </section>
  );

  const noticeCards = (
    <>
      {retiredNotice ? (
        <div
          className="card row"
          role="status"
          style={{
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 10,
            borderColor: "var(--color-border-strong)",
          }}
        >
          <span style={{ fontSize: 12, color: "var(--color-text-body)", lineHeight: 1.5 }}>{retiredNotice}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label="Dismiss notice"
            onClick={() => setRetiredNotice(null)}
            style={{ minHeight: 44, minWidth: 44 }}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {withheld ? (
        <div
          className="card stack"
          role="alert"
          style={{ gap: 8, borderColor: "var(--color-warning, var(--color-border-strong))" }}
        >
          <div className="row" style={{ alignItems: "flex-start", gap: 8 }}>
            <AlertTriangle
              size={16}
              aria-hidden="true"
              style={{ color: "var(--color-warning, var(--color-text-muted))", flex: "none", marginTop: 2 }}
            />
            <div>
              <strong style={{ fontSize: 13, color: "var(--color-text-heading)" }}>Partial report data</strong>
              <p className="muted" style={{ margin: "4px 0 0", lineHeight: 1.5 }}>
                Some report data could not load. Partial results are marked and affected totals are withheld.{" "}
                {pluralize(dataset?.failedProjectCount ?? 0, "project")} could not be loaded; data from{" "}
                {pluralize(dataset?.projects.length ?? 0, "accessible project")} is shown.
              </p>
            </div>
          </div>
          <div>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleRetry}
              disabled={loading}
              aria-busy={loading ? true : undefined}
              style={{ minHeight: 44 }}
            >
              <RotateCcw size={14} aria-hidden="true" /> Retry
            </button>
          </div>
        </div>
      ) : null}

      {(offline || stale) && dataset ? (
        <div className="card stack" role="status" style={{ gap: 8 }}>
          <div className="row" style={{ alignItems: "flex-start", gap: 8 }}>
            {offline ? (
              <WifiOff size={16} aria-hidden="true" style={{ marginTop: 2, flex: "none" }} />
            ) : (
              <AlertTriangle size={16} aria-hidden="true" style={{ marginTop: 2, flex: "none" }} />
            )}
            <p style={{ margin: 0, fontSize: 12, color: "var(--color-text-body)", lineHeight: 1.5 }}>
              {offline
                ? `You are offline. Showing data as of ${formatClockInTimeZone(dataset.loadedAt, tz)}. Reconnect or retry.`
                : refreshError
                  ? `Refresh failed. Showing data as of ${formatClockInTimeZone(dataset.loadedAt, tz)}. Retry.`
                  : `Showing saved data as of ${formatClockInTimeZone(dataset.loadedAt, tz)}.`}
            </p>
          </div>
          <div>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleRetryOffline}
              disabled={loading}
              aria-busy={loading ? true : undefined}
              style={{ minHeight: 44 }}
            >
              <RotateCcw size={14} aria-hidden="true" /> Retry
            </button>
          </div>
        </div>
      ) : null}
    </>
  );

  // ── Offline with no data ─────────────────────────────────────────────────

  if (offline && !dataset) {
    return (
      <div className="page">
        {header}
        {nav}
        {controls}
        <section className="card stack" role="alert" style={{ alignItems: "flex-start", gap: 10 }}>
          <h2
            ref={offlineHeadingRef}
            tabIndex={-1}
            style={{ margin: 0, fontSize: 16, color: "var(--color-text-heading)" }}
          >
            You are offline
          </h2>
          <p className="muted" style={{ margin: 0, maxWidth: "70ch", lineHeight: 1.5 }}>
            You are offline. No saved report data is available. Reconnect or retry.
          </p>
          <button type="button" className="btn-secondary" onClick={handleRetryOffline} style={{ minHeight: 44 }}>
            <RotateCcw size={14} aria-hidden="true" /> Retry
          </button>
        </section>
        {liveRegions}
      </div>
    );
  }

  // ── Empty / error content ────────────────────────────────────────────────

  let content: ReactNode = null;

  if (previewState === "loading") {
    content = (
      <div className="card stack" role="status" aria-busy="true" style={{ gap: 10 }}>
        <span className="muted">Loading report.</span>
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            style={{
              height: index === 0 ? 18 : 12,
              width: `${index === 0 ? 42 : 100 - index * 8}%`,
              borderRadius: 6,
              background: "var(--color-surface-sunken)",
            }}
          />
        ))}
      </div>
    );
  } else if (previewState === "error") {
    content = (
      <section className="card stack" role="alert" style={{ alignItems: "flex-start", gap: 10 }}>
        <h2 tabIndex={-1} style={{ margin: 0, fontSize: 16, color: "var(--color-text-heading)" }}>
          Report could not load
        </h2>
        <p className="muted" style={{ margin: 0 }}>
          Report could not load. Retry.
        </p>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setPreviewState("ready");
            void loadDataset("retry");
          }}
          style={{ minHeight: 44 }}
        >
          <RotateCcw size={14} aria-hidden="true" /> Retry
        </button>
      </section>
    );
  } else if (previewState === "empty") {
    content = (
      <EmptyStatePanel
        title="No work items in this period"
        description="No work items were found in the selected period."
      >
        <button type="button" className="btn-secondary" onClick={focusPeriodControl} style={{ minHeight: 44 }}>
          Change period
        </button>
        <button type="button" className="btn-secondary" onClick={handleClearFilters} style={{ minHeight: 44 }}>
          Clear filters
        </button>
      </EmptyStatePanel>
    );
  } else if (cycleDataFailed) {
    content = (
      <section className="card stack" role="alert" style={{ alignItems: "flex-start", gap: 10 }}>
        <h2
          ref={cycleErrorHeadingRef}
          tabIndex={-1}
          style={{ margin: 0, fontSize: 16, color: "var(--color-text-heading)" }}
        >
          Cycle data could not be loaded
        </h2>
        <p className="muted" style={{ margin: 0, maxWidth: "70ch", lineHeight: 1.5 }}>
          Report could not load. Retry, or switch to By period.
        </p>
        <div className="row" style={{ gap: 8 }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleRetry}
            disabled={loading}
            aria-busy={loading ? true : undefined}
            style={{ minHeight: 44 }}
          >
            <RotateCcw size={14} aria-hidden="true" /> Retry
          </button>
          <button type="button" className="btn-secondary" onClick={handleSwitchToPeriod} style={{ minHeight: 44 }}>
            Switch to By period
          </button>
        </div>
      </section>
    );
  } else if (effectiveEmptyKind !== "none") {
    if (effectiveEmptyKind === "first_use") {
      const targetProject = scopedProjects[0];
      content = (
        <EmptyStatePanel
          title="No work items yet"
          description={
            scopedProject
              ? "There are no work items in this project yet."
              : "There are no work items in your accessible projects yet."
          }
        >
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate(targetProject ? `/app/projects/${targetProject.id}/work-items` : "/app/projects")}
            style={{ minHeight: 44 }}
          >
            Open work items
          </button>
        </EmptyStatePanel>
      );
    } else if (effectiveEmptyKind === "no_cycles") {
      content = (
        <EmptyStatePanel
          title="No cycles with a start and end date to plot"
          description="Switch to By period to see velocity by week or month."
        >
          <button type="button" className="btn-secondary" onClick={handleSwitchToPeriod} style={{ minHeight: 44 }}>
            Switch to By period
          </button>
        </EmptyStatePanel>
      );
    } else if (effectiveEmptyKind === "default_filter") {
      content = (
        <EmptyStatePanel
          title="No work items in the selected period match the default statuses"
          description="Change the period or clear filters to broaden the range."
        >
          <button type="button" className="btn-secondary" onClick={focusPeriodControl} style={{ minHeight: 44 }}>
            Change period
          </button>
          <button type="button" className="btn-secondary" onClick={handleClearFilters} style={{ minHeight: 44 }}>
            Clear filters
          </button>
        </EmptyStatePanel>
      );
    } else if (effectiveEmptyKind === "filtered") {
      content = (
        <EmptyStatePanel
          title="No work items match the selected filters"
          description="Use Clear filters to broaden the range."
        >
          <button type="button" className="btn-secondary" onClick={handleClearFilters} style={{ minHeight: 44 }}>
            Clear filters
          </button>
        </EmptyStatePanel>
      );
    } else {
      content = (
        <EmptyStatePanel title="No work items in this period" description="Change the period to see a different range.">
          <button type="button" className="btn-secondary" onClick={focusPeriodControl} style={{ minHeight: 44 }}>
            Change period
          </button>
        </EmptyStatePanel>
      );
    }
  } else if (dataset && reportResult && reportResult.totalItems === 0 && withheld) {
    content = (
      <EmptyStatePanel
        title="No matching work items in the loaded projects"
        description="Some report data could not load. Results and totals are withheld."
      >
        <button
          type="button"
          className="btn-secondary"
          onClick={handleRetry}
          disabled={loading}
          style={{ minHeight: 44 }}
        >
          <RotateCcw size={14} aria-hidden="true" /> Retry
        </button>
      </EmptyStatePanel>
    );
  } else if (dataset && reportResult) {
    content =
      reportKind === "distribution" ? (
        <DistributionContent result={reportResult as DistributionReportResult} withheld={withheld} />
      ) : (
        <SeriesContent result={reportResult as SeriesReportResult} reportKind={reportKind} withheld={withheld} />
      );
  }

  return (
    <div className="page">
      {header}
      {nav}
      {controls}
      {noticeCards}
      {content}
      <FilterSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        triggerRef={filtersTriggerRef}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={handleReset} style={{ minHeight: 44 }}>
              <RotateCcw size={14} aria-hidden="true" /> Reset
            </button>
            {runButton(true)}
          </>
        }
      >
        {sheetFilterControls}
        {hasUnappliedChanges ? <p className="report-dirty-hint">Unapplied changes — run report to update.</p> : null}
      </FilterSheet>
      {liveRegions}
    </div>
  );
}

// ── Report content views ───────────────────────────────────────────────────

function SeriesContent({
  result,
  reportKind,
  withheld,
}: {
  result: SeriesReportResult;
  reportKind: ReportKind;
  withheld: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const chartId = `report-chart-${id}`;
  const tableId = `report-table-${id}`;
  const metric = result.metric;
  const metricLabel = METRIC_LABELS[metric];
  const unitWord = metric === "points" ? "point" : "work item";
  const valueText = (value: number) => pluralize(value, unitWord);
  const totalText = withheld ? "Withheld" : valueText(result.totalValue);
  const rangeCaption = formatRangeCaption(result.range);
  const viewLabel =
    reportKind === "developed"
      ? "Developed"
      : result.kind === "velocity-cycle"
        ? VELOCITY_VIEW_LABELS.cycle
        : VELOCITY_VIEW_LABELS.period;

  const chartData: ChartDatum[] = result.buckets.map((bucket) => {
    const isSpecial =
      bucket.kind === "outside" ||
      bucket.key === "__untyped__" ||
      bucket.key === "__unassigned__" ||
      bucket.key === "__untagged__";
    return {
      key: bucket.key,
      label: bucket.label,
      sublabel: bucket.sublabel,
      value: bucket.value,
      displayValue: valueText(bucket.value),
      detail: `${pluralize(bucket.itemCount, "work item")}${metric === "points" && bucket.notEstimated > 0 ? `, ${bucket.notEstimated} no points` : ""}`,
      note: metric === "points" && bucket.notEstimated > 0 ? `${bucket.notEstimated} No points` : undefined,
      pattern: isSpecial,
    };
  });

  const chartTitle =
    reportKind === "developed"
      ? `Work items developed by period (${metricLabel})`
      : result.kind === "velocity-cycle"
        ? `Velocity by cycle (${metricLabel})`
        : `Velocity by period (${metricLabel})`;

  const partialText = withheld ? " Partial data — affected totals are withheld." : "";
  const chartSummary =
    reportKind === "developed"
      ? `Developed from ${formatRangeLabel(result.range)}, ${metricLabel}: ${totalText}${metric === "points" && result.totalNotEstimated > 0 ? `, ${result.totalNotEstimated} no points` : ""}${result.totalNotEstimated > 0 && withheld ? "" : ""}.${partialText}`
      : `Velocity ${viewLabel} from ${formatRangeLabel(result.range)}, ${metricLabel}: ${totalText}, ${pluralize(result.buckets.length, "bucket")}${result.outsideDisclosure ? `. ${result.outsideDisclosure}` : ""}.${partialText}`;

  const ariaLabel = `${chartTitle} chart for ${formatRangeLabel(result.range)}`;

  const columns = [
    { key: "bucket", label: result.kind === "velocity-cycle" ? "Cycle" : "Period" },
    { key: "items", label: "Work items", numeric: true },
    { key: "value", label: metricLabel, numeric: true },
    ...(metric === "points" ? [{ key: "notEstimated", label: "No points", numeric: true }] : []),
  ];

  const rows = result.buckets.map((bucket) => ({
    key: bucket.key,
    cells: {
      bucket: (
        <span>
          {bucket.label}
          {bucket.sublabel ? (
            <>
              <br />
              <span className="muted" style={{ fontWeight: 400 }}>
                {bucket.sublabel}
              </span>
            </>
          ) : null}
        </span>
      ),
      items: formatNumber(bucket.itemCount),
      value: valueText(bucket.value),
      notEstimated: bucket.notEstimated > 0 ? `${formatNumber(bucket.notEstimated)} No points` : "0",
    },
  }));

  const totalRow = {
    cells: {
      bucket: "Total",
      items: withheld ? "Withheld" : formatNumber(result.totalItems),
      value: totalText,
      notEstimated: withheld
        ? "Withheld"
        : result.totalNotEstimated > 0
          ? `${formatNumber(result.totalNotEstimated)} No points`
          : "0",
    },
  };

  const tableCaption =
    reportKind === "developed"
      ? `Developed, ${rangeCaption}, ${metricLabel}`
      : `Velocity, ${viewLabel}, ${metricLabel}, ${rangeCaption}`;

  const tableNoteParts: string[] = [];
  if (metric === "points" && result.totalNotEstimated > 0) {
    tableNoteParts.push("Work items with no points contribute 0 points and appear as No points.");
  }
  if (result.omittedDisclosure) tableNoteParts.push(result.omittedDisclosure);
  if (result.outsideDisclosure) tableNoteParts.push(result.outsideDisclosure);

  return (
    <>
      <div className="grid-4">
        <StatCard label="Work items" value={withheld ? "Withheld" : formatNumber(result.totalItems)} />
        <StatCard label={metricLabel} value={totalText} />
        {metric === "points" ? (
          <StatCard
            label="No points"
            value={withheld ? "Withheld" : formatNumber(result.totalNotEstimated)}
            help="Contribute 0 points"
          />
        ) : null}
        <StatCard
          label="Buckets"
          value={formatNumber(result.buckets.length)}
          help={result.kind === "velocity-cycle" ? "Includes Outside cycles when present" : undefined}
        />
      </div>

      {result.omittedDisclosure ? (
        <p className="muted" role="status" style={{ margin: 0 }}>
          {result.omittedDisclosure}
        </p>
      ) : null}
      {result.outsideDisclosure ? (
        <p className="muted" role="status" style={{ margin: 0 }}>
          {result.outsideDisclosure}
        </p>
      ) : null}

      <section className="card stack" style={{ gap: 16 }}>
        <BarChart
          chartId={chartId}
          title={chartTitle}
          summary={chartSummary}
          ariaLabel={ariaLabel}
          data={chartData}
          tableId={tableId}
          partial={withheld}
        />
        <ReportTable
          tableId={tableId}
          caption={tableCaption}
          columns={columns}
          rows={rows}
          totalRow={totalRow}
          note={tableNoteParts.length ? tableNoteParts.join(" ") : undefined}
          describedByChart={chartId}
          minWidth={metric === "points" ? 620 : 540}
        />
        {withheld ? (
          <p className="muted" role="note" style={{ margin: 0 }}>
            Partial data: affected counts and totals are withheld until all accessible projects load.
          </p>
        ) : null}
      </section>
    </>
  );
}

function DistributionContent({ result, withheld }: { result: DistributionReportResult; withheld: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const chartId = `report-chart-${id}`;
  const tableId = `report-table-${id}`;
  const dimensionLabel = DISTRIBUTION_DIMENSION_LABELS[result.dimension];
  const rangeCaption = formatRangeCaption(result.range);
  const rangeLabel = formatRangeLabel(result.range);
  const partialText = withheld ? " Partial data — affected totals are withheld." : "";

  const chartData: ChartDatum[] = result.buckets.map((bucket) => {
    const isSpecial = bucket.key === "__untyped__" || bucket.key === "__unassigned__" || bucket.key === "__untagged__";
    return {
      key: bucket.key,
      label: bucket.label,
      value: bucket.value,
      displayValue: pluralize(bucket.value, "work item"),
      detail: result.multiplicityNote ?? undefined,
      pattern: isSpecial,
    };
  });

  const summaryLead = result.multiplicityNote
    ? `${result.multiplicityNote}.`
    : `${pluralize(result.totalCounts, "work item")} across ${pluralize(result.buckets.length, "bucket")}.`;
  const chartSummary = `Distribution by ${dimensionLabel} from ${rangeLabel}: ${summaryLead}${partialText}`;
  const ariaLabel = `Distribution by ${dimensionLabel} chart for ${rangeLabel}`;

  const columns = [
    { key: "bucket", label: dimensionLabel },
    { key: "value", label: "Work items", numeric: true },
  ];

  const rows = result.buckets.map((bucket) => ({
    key: bucket.key,
    cells: {
      bucket: bucket.label,
      value: withheld ? "Withheld" : pluralize(bucket.value, "work item"),
    },
  }));

  const totalRow = {
    cells: {
      bucket: result.multiplicityNote ? "Total (multiplicity)" : "Total",
      value: withheld ? "Withheld" : pluralize(result.totalCounts, "work item"),
    },
  };

  const tableCaption = `Distribution, ${dimensionLabel}, ${rangeCaption}`;

  return (
    <>
      <div className="grid-3">
        <StatCard label="Work items" value={withheld ? "Withheld" : formatNumber(result.totalItems)} />
        <StatCard
          label={result.multiplicityNote ? "Total counts" : "Buckets"}
          value={
            withheld ? "Withheld" : formatNumber(result.multiplicityNote ? result.totalCounts : result.buckets.length)
          }
          help={result.multiplicityNote ? "Can exceed work item count" : undefined}
        />
        <StatCard label="Dimension" value={dimensionLabel} />
      </div>

      <section className="card stack" style={{ gap: 16 }}>
        <BarChart
          chartId={chartId}
          title={`Distribution by ${dimensionLabel}`}
          summary={chartSummary}
          ariaLabel={ariaLabel}
          data={chartData}
          tableId={tableId}
          partial={withheld}
        />
        <ReportTable
          tableId={tableId}
          caption={tableCaption}
          columns={columns}
          rows={rows}
          totalRow={totalRow}
          note={result.multiplicityNote ?? undefined}
          describedByChart={chartId}
          minWidth={420}
        />
        {withheld ? (
          <p className="muted" role="note" style={{ margin: 0 }}>
            Partial data: affected counts and totals are withheld until all accessible projects load.
          </p>
        ) : null}
      </section>
    </>
  );
}
