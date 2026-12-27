import { useId, type CSSProperties, type ReactNode } from "react";
import type { PlaneTicketType } from "../api/types";

type GlyphKey = "epic" | "story" | "task" | "spike" | "bug" | "generic";

/** Built-in Gradient Orb colors, matched by ticket type name (or is_epic). */
const BUILTIN_TICKET_TYPES: Record<string, { name: string; color: string; deep: string }> = {
  epic: { name: "Epic", color: "#8b5cf6", deep: "#6d28d9" },
  story: { name: "Story", color: "#10b981", deep: "#047857" },
  task: { name: "Task", color: "#3b82f6", deep: "#1d4ed8" },
  spike: { name: "Spike", color: "#f59e0b", deep: "#b45309" },
  bug: { name: "Bug", color: "#ef4444", deep: "#b91c1c" },
};

/** Deterministic palette for custom ticket types without a logo color. */
const CUSTOM_PALETTE: ReadonlyArray<{ color: string; deep: string }> = [
  { color: "#0ea5e9", deep: "#075985" },
  { color: "#14b8a6", deep: "#115e59" },
  { color: "#6366f1", deep: "#3730a3" },
  { color: "#ec4899", deep: "#9d174d" },
  { color: "#f97316", deep: "#9a3412" },
  { color: "#84cc16", deep: "#3f6212" },
  { color: "#a855f7", deep: "#6b21a8" },
  { color: "#64748b", deep: "#334155" },
];

const GLYPH_NODES: Record<GlyphKey, ReactNode> = {
  epic: (
    <g fill="rgba(255,255,255,0.24)" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3.6 3.7 8.1 12 12.6l8.3-4.5L12 3.6Z" />
      <path d="m3.7 12 8.3 4.5 8.3-4.5" />
      <path d="m3.7 15.8 8.3 4.5 8.3-4.5" />
    </g>
  ),
  story: (
    <g fill="rgba(255,255,255,0.24)" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.4 6.1c2.5-.4 5 .2 7.6 1.8 2.6-1.6 5.1-2.2 7.6-1.8v11c-2.5-.3-5 .2-7.6 1.7-2.6-1.5-5.1-2-7.6-1.7v-11Z" />
      <path d="M12 7.9v10.9" />
    </g>
  ),
  task: (
    <g fill="rgba(255,255,255,0.24)" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.9" y="3.9" width="16.2" height="16.2" rx="4.2" />
      <path d="m8 12.2 2.6 2.6 5.4-5.3" />
    </g>
  ),
  spike: (
    <g fill="rgba(255,255,255,0.24)" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.5 3.4 5.9 13h4.9l-.6 7.6 8-10h-5.1l.4-7.2Z" />
    </g>
  ),
  bug: (
    <g fill="rgba(255,255,255,0.24)" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M8.9 7.6a3.1 3.1 0 0 1 6.2 0" />
      <rect x="6.8" y="7.6" width="10.4" height="11.6" rx="5.2" />
      <path d="M12 8.2v10.4M7.3 11.4H3.8M20.2 11.4h-3.5M7.3 15.1H3.8M20.2 15.1h-3.5M8.2 18.1l-2.4 1.5M15.8 18.1l2.4 1.5M9.2 5.2 7.7 3.7M14.8 5.2l1.5-1.5" />
    </g>
  ),
  generic: (
    <g fill="rgba(255,255,255,0.24)" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.1 6.8h15.8v2.9a2.3 2.3 0 0 0 0 4.6v2.9H4.1v-2.9a2.3 2.3 0 0 0 0-4.6V6.8Z" />
      <path d="M9.1 10.5h5.8M9.1 13.5h3.8" fill="none" />
    </g>
  ),
};

function builtinKeyFor(name: string | undefined, isEpic: boolean | undefined): GlyphKey | null {
  const normalized = (name ?? "").trim().toLowerCase();
  if (normalized in BUILTIN_TICKET_TYPES) return normalized as GlyphKey;
  if (isEpic) return "epic";
  return null;
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());
}

function deepColorOf(color: string): string {
  const raw = color.trim().replace("#", "");
  const hex = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const channels = [0, 2, 4].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.68));
  return `#${channels.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash;
}

function logoColorOf(logoProps: Record<string, unknown> | null | undefined): string | null {
  const icon = (logoProps as { icon?: { color?: unknown } } | null | undefined)?.icon;
  return isHexColor(icon?.color) ? icon.color.trim() : null;
}

export interface ResolvedTicketType {
  glyph: GlyphKey;
  name: string;
  color: string;
  deep: string;
  builtin: boolean;
}

export function resolveTicketType(
  typeId: string | null | undefined,
  ticketTypesById?: Record<string, PlaneTicketType>,
): ResolvedTicketType {
  const type = typeId ? ticketTypesById?.[typeId] : undefined;
  if (type) {
    const builtinKey = builtinKeyFor(type.name, type.is_epic);
    if (builtinKey) {
      const builtin = BUILTIN_TICKET_TYPES[builtinKey];
      return {
        glyph: builtinKey,
        name: (type.name ?? "").trim() || builtin.name,
        color: builtin.color,
        deep: builtin.deep,
        builtin: true,
      };
    }
    const seed = typeId ?? type.id ?? type.name ?? "";
    const logoColor = logoColorOf(type.logo_props);
    const palette = CUSTOM_PALETTE[hashString(seed) % CUSTOM_PALETTE.length];
    const matchedPalette = logoColor
      ? CUSTOM_PALETTE.find((entry) => entry.color.toLowerCase() === logoColor.toLowerCase())
      : undefined;
    const color = logoColor ?? palette.color;
    return {
      glyph: "generic",
      name: (type.name ?? "").trim() || "Work item",
      color,
      deep: matchedPalette?.deep ?? (logoColor ? deepColorOf(logoColor) : palette.deep),
      builtin: false,
    };
  }
  const fallback = CUSTOM_PALETTE[hashString(typeId ?? "") % CUSTOM_PALETTE.length];
  return { glyph: "generic", name: "Work item", color: fallback.color, deep: fallback.deep, builtin: false };
}

export interface TicketTypeIconProps {
  typeId?: string | null;
  ticketTypesById?: Record<string, PlaneTicketType>;
  size?: number;
  className?: string;
}

/**
 * Gradient Orb ticket type icon. Renders a circular gradient medallion with a soft white glyph
 * and exposes the ticket type name as a native tooltip and accessible image name.
 */
export function TicketTypeIcon({ typeId, ticketTypesById, size = 16, className }: TicketTypeIconProps) {
  const resolved = resolveTicketType(typeId, ticketTypesById);
  const glyphId = `tt-glyph-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <span
      className={["ticket-type-icon", className].filter(Boolean).join(" ")}
      role="img"
      aria-label={resolved.name}
      title={resolved.name}
      style={
        {
          "--tt-size": `${size}px`,
          "--tt-color": resolved.color,
          "--tt-deep": resolved.deep,
        } as CSSProperties
      }
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <defs>
          <symbol id={glyphId} viewBox="0 0 24 24">
            {GLYPH_NODES[resolved.glyph]}
          </symbol>
        </defs>
        <use href={`#${glyphId}`} />
      </svg>
    </span>
  );
}
