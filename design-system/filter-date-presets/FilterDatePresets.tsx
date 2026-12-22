/** Filter date presets dialog applying a documented date range and announcing it. */
import { forwardRef, useId, useState, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';

export interface DatePresetRange {
  preset: string;
  start: string;
  end: string;
}

export interface FilterDatePresetsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  open?: boolean;
  disabled?: boolean;
  /** Today's ISO day used as the anchor for relative presets. */
  today?: string | null;
  /** Currently selected preset id. */
  value?: string | null;
  label?: string | null;
  onChange?: (preset: string) => void;
  onApply?: (range: DatePresetRange) => void;
  onCancel?: () => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4 text-text-body';
const TITLE = 'm-0 text-caption font-medium text-text-heading';
const LIST = 'flex flex-wrap gap-2';
const PRESET =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 text-caption text-text-body ' +
  'data-[selected=true]:border-transparent data-[selected=true]:bg-surface-brand data-[selected=true]:text-text-on-brand ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const ACTION =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-default bg-surface-raised px-3 text-caption text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const STATUS = 'm-0 text-caption text-success';

const PRESETS = ['today', 'yesterday', 'last-7', 'last-30', 'this-month'] as const;
type PresetId = (typeof PRESETS)[number];

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function rangeFor(preset: PresetId, today: string): DatePresetRange {
  if (preset === 'yesterday') return { preset, start: addDays(today, -1), end: addDays(today, -1) };
  if (preset === 'last-7') return { preset, start: addDays(today, -6), end: today };
  if (preset === 'last-30') return { preset, start: addDays(today, -29), end: today };
  if (preset === 'this-month') {
    const [y, m] = today.split('-').map(Number) as [number, number, number];
    const first = `${y}-${String(m).padStart(2, '0')}-01`;
    const last = new Date(Date.UTC(y, m, 0));
    return { preset, start: first, end: `${last.getUTCFullYear()}-${String(last.getUTCMonth() + 1).padStart(2, '0')}-${String(last.getUTCDate()).padStart(2, '0')}` };
  }
  return { preset: 'today', start: today, end: today };
}

export const FilterDatePresets = forwardRef<HTMLDivElement, FilterDatePresetsProps>(function FilterDatePresets(
  { open = false, disabled = false, today = '2026-03-15', value = null, label = null, onChange, onApply, onCancel, className, ...rest },
  ref,
) {
  const t = useTranslator('filter-date-presets');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [selected, setSelected] = useState<PresetId>((value as PresetId) ?? 'today');
  const [applied, setApplied] = useState<string | null>(null);
  const states = [open ? 'open' : '', disabled ? 'disabled' : ''].filter(Boolean).join(' ');
  const anchor = today ?? '2026-03-15';
  const labelId = `${uid}-label`;

  const choose = (preset: PresetId) => {
    setSelected(preset);
    onChange?.(preset);
  };

  const apply = () => {
    const range = rangeFor(selected, anchor);
    setApplied(t('applied', { start: range.start, end: range.end }));
    onApply?.(range);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="filter-date-presets"
      data-part="root"
      data-state={states || undefined}
      role="dialog"
      aria-labelledby={labelId}
      aria-modal="false"
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <h2 id={labelId} data-part="label" className={TITLE}>{label ?? t('title')}</h2>
      <div className={LIST}>
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            data-part="preset"
            data-preset={preset}
            data-selected={preset === selected ? 'true' : 'false'}
            aria-pressed={preset === selected}
            className={PRESET}
            disabled={disabled}
            hidden={!open}
            onClick={() => choose(preset)}
          >
            {t(presetKey(preset))}
          </button>
        ))}
      </div>
      <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2">
        <button type="button" data-part="cancel" className={ACTION} disabled={disabled} onClick={() => onCancel?.()}>
          {t('cancel')}
        </button>
        <button type="button" data-part="apply" className={ACTION} disabled={disabled} onClick={apply}>
          {t('apply')}
        </button>
      </div>
      <p data-part="status" role="status" aria-live="polite" className={STATUS}>{applied ?? ''}</p>
    </div>
  );
});

function presetKey(preset: PresetId): string {
  if (preset === 'last-7') return 'last7';
  if (preset === 'last-30') return 'last30';
  if (preset === 'this-month') return 'thisMonth';
  return preset;
}
