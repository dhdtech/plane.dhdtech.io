import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, CircleAlert, RotateCcw } from "lucide-react";
import { Badge } from "@ds/badge/Badge";
import { Button } from "@ds/button/Button";
import { EmptyState } from "@ds/empty-state/EmptyState";
import { InlineAlert } from "@ds/inline-alert/InlineAlert";
import { navigate, routeHref } from "../app/router";

export type Tone = "neutral" | "info" | "success" | "warning" | "error" | "brand";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div>
        {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {actions ? <div className="head-actions">{actions}</div> : null}
    </header>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {title || action ? (
        <div className="section-row">
          <div>
            {title ? <h2 className="card-title">{title}</h2> : null}
            {subtitle ? <p className="card-sub">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function LoadingBlock({ label = "Loading…", rows = 4 }: { label?: string; rows?: number }) {
  return (
    <div className="card stack" role="status" aria-busy="true" style={{ gap: 10 }}>
      <span className="muted">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="ds-suspends"
          style={{
            height: i === 0 ? 18 : 12,
            width: `${i === 0 ? 42 : 100 - i * 8}%`,
            borderRadius: 6,
            background: "var(--color-surface-sunken)",
          }}
        />
      ))}
    </div>
  );
}

export function EmptyBlock({
  title,
  description,
  actionLabel,
  onAction,
  compact,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}) {
  return (
    <EmptyState
      icon="inbox"
      title={title}
      description={description}
      action={onAction}
      actionLabel={actionLabel ?? null}
      variant={compact ? "compact" : "default"}
    />
  );
}

export function ErrorBlock({
  message = "Something went wrong while loading this view.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="card stack" role="alert">
      <InlineAlert tone="error" title="Could not load this view" description={message} />
      {onRetry ? (
        <div>
          <Button variant="secondary" onClick={onRetry}>
            <RotateCcw size={14} aria-hidden="true" /> Retry
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function StateBlock({
  state,
  label,
  onRetry,
  emptyTitle,
  emptyBody,
  emptyAction,
  onEmptyAction,
}: {
  state: "loading" | "error" | "empty";
  label?: string;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyBody?: string;
  emptyAction?: string;
  onEmptyAction?: () => void;
}) {
  if (state === "loading") return <LoadingBlock label={label} />;
  if (state === "error") return <ErrorBlock onRetry={onRetry} />;
  return (
    <EmptyBlock
      title={emptyTitle ?? "Nothing here yet"}
      description={emptyBody}
      actionLabel={emptyAction}
      onAction={onEmptyAction}
    />
  );
}

export const STATUS_TONE: Record<string, Tone> = {
  backlog: "neutral",
  todo: "neutral",
  "to do": "neutral",
  pending: "warning",
  "in progress": "info",
  started: "info",
  "in review": "warning",
  review: "warning",
  done: "success",
  completed: "success",
  accepted: "success",
  declined: "error",
  blocked: "error",
  "at risk": "warning",
  snoozed: "neutral",
  published: "success",
  draft: "neutral",
};

export function StatusBadge({ status, color }: { status: string; color?: string }) {
  const key = status.toLowerCase();
  const tone = STATUS_TONE[key] ?? "neutral";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      {color ? (
        <span
          aria-hidden="true"
          style={{ width: 8, height: 8, borderRadius: 99, background: color, display: "inline-block" }}
        />
      ) : null}
      <Badge tone={tone} variant="subtle" size="sm" label={status} />
    </span>
  );
}

export const PRIORITY_TONE: Record<string, Tone> = {
  urgent: "error",
  high: "error",
  medium: "warning",
  low: "info",
  none: "neutral",
};

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <Badge tone={PRIORITY_TONE[priority.toLowerCase()] ?? "neutral"} variant="outlined" size="sm" label={priority} />
  );
}

export function AvatarChip({ name, size = "sm" }: { name: string; size?: "sm" | "md" }) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className={size === "md" ? "avatar-md" : "avatar-sm"} aria-hidden="true">
      {initials}
    </span>
  );
}

export function Dropdown({
  trigger,
  children,
  align = "left",
  width,
}: {
  trigger: (open: boolean) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "left" | "right";
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <div ref={ref} style={{ position: "relative", display: "inline-flex" }}>
      <span onClick={() => setOpen((v) => !v)}>{trigger(open)}</span>
      {open ? (
        <div className="dropdown" style={{ top: "calc(100% + 6px)", [align]: 0, minWidth: width ?? 200 }}>
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

export function ChevronSelect({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  label: string;
}) {
  return (
    <label
      style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--color-text-muted)" }}
    >
      <span
        className="sr-only"
        style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}
      >
        {label}
      </span>
      <span aria-hidden="true" style={{ display: "none" }}>
        {label}
      </span>
      <span style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
        <select
          aria-label={label}
          className="state-select"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ appearance: "none", paddingRight: 26 }}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={13}
          aria-hidden="true"
          style={{ position: "absolute", right: 8, pointerEvents: "none", color: "var(--color-text-muted)" }}
        />
      </span>
    </label>
  );
}

export function KpiCard({
  label,
  value,
  delta,
  tone = "brand",
  icon,
}: {
  label: string;
  value: string;
  delta?: string;
  tone?: Tone;
  icon?: ReactNode;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        {icon ? (
          <span className="stat-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </div>
      <strong className="stat-value">{value}</strong>
      {delta ? <span className="stat-delta">{delta}</span> : null}
    </div>
  );
}

export function LogoLockup({ href = "#/app/home" }: { href?: string }) {
  const path = href.startsWith("#") ? href.slice(1) : href;
  return (
    <a
      className="plane-lockup"
      href={routeHref(path)}
      aria-label="Plane home"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        navigate(path);
      }}
    >
      <img className="logo-light" src="/brand/logo-on-light.svg" alt="Plane" />
      <img className="logo-dark" src="/brand/logo-on-dark.svg" alt="Plane" />
    </a>
  );
}
