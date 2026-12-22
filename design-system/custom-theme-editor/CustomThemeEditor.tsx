/** Custom theme palette editor with primary/background/dark hex fields, import/export and reload toast. */
import { forwardRef, useId, useState, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';

export interface PaletteColors {
  primary: string;
  background: string;
  darkBackground: string;
}

export interface CustomThemeEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  palette?: PaletteColors | null;
  importText?: string | null;
  label?: string | null;
  disabled?: boolean;
  saving?: boolean;
  error?: string | null;
  onApply?: (palette: PaletteColors) => void;
  onExport?: (json: string) => void;
  onImport?: (palette: PaletteColors) => void;
}

const DEFAULT_PALETTE: PaletteColors = { primary: '#2563eb', background: '#ffffff', darkBackground: '#111827' };

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4 text-text-body';
const TITLE = 'm-0 text-caption font-medium text-text-heading';
const FIELD = 'flex w-full min-w-0 flex-col gap-1';
const LABEL = 'w-full max-w-full text-caption font-medium text-text-body';
const INPUT =
  'block w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 py-2 min-h-[var(--component-field-height)] text-body text-text-body outline-none disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const TEXTAREA = INPUT + ' min-h-[var(--component-field-height)] resize-none';
const ACTIONS = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const BUTTON =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-3 text-caption font-medium text-text-on-brand ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const SECONDARY = BUTTON.replace('border-transparent bg-surface-brand text-text-on-brand', 'border-border-default bg-surface-raised text-text-body');
const PREVIEW = 'flex w-full min-w-0 items-center gap-2';
const SWATCH = 'inline-block size-[var(--size-8)] rounded-sm border-[length:var(--border-width-hairline)] border-border-default';
const TOAST = 'm-0 rounded-md bg-surface-selected px-3 py-2 text-caption text-text-body';
const ERROR = 'm-0 text-caption text-error';

type FieldKey = keyof PaletteColors;

function normalizeHex(input: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!match) return null;
  const h = match[1]!.toLowerCase();
  return `#${h.length === 3 ? h.split('').map((c) => c + c).join('') : h}`;
}

function parsePalette(raw: string): PaletteColors | null {
  try {
    const data = JSON.parse(raw) as Partial<PaletteColors>;
    const primary = normalizeHex(String(data.primary ?? ''));
    const background = normalizeHex(String(data.background ?? ''));
    const darkBackground = normalizeHex(String(data.darkBackground ?? ''));
    if (!primary || !background || !darkBackground) return null;
    return { primary, background, darkBackground };
  } catch {
    return null;
  }
}

export const CustomThemeEditor = forwardRef<HTMLDivElement, CustomThemeEditorProps>(function CustomThemeEditor(
  {
    palette: paletteProp = null,
    importText: importProp = null,
    label = null,
    disabled = false,
    saving = false,
    error = null,
    onApply,
    onExport,
    onImport,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('custom-theme-editor');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const initial = paletteProp ?? DEFAULT_PALETTE;
  const [palette, setPalette] = useState<PaletteColors>({
    primary: normalizeHex(initial.primary) ?? DEFAULT_PALETTE.primary,
    background: normalizeHex(initial.background) ?? DEFAULT_PALETTE.background,
    darkBackground: normalizeHex(initial.darkBackground) ?? DEFAULT_PALETTE.darkBackground,
  });
  const [drafts, setDrafts] = useState<Record<FieldKey, string>>({
    primary: normalizeHex(initial.primary) ?? DEFAULT_PALETTE.primary,
    background: normalizeHex(initial.background) ?? DEFAULT_PALETTE.background,
    darkBackground: normalizeHex(initial.darkBackground) ?? DEFAULT_PALETTE.darkBackground,
  });
  const [importText, setImportText] = useState(importProp ?? JSON.stringify(palette, null, 2));
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const bad = Boolean(error || fieldError);
  const states = [disabled ? 'disabled' : '', saving ? 'saving' : '', bad ? 'error' : ''].filter(Boolean).join(' ');
  const errorId = `${uid}-error`;
  const labelId = `${uid}-label`;

  const editField = (key: FieldKey, raw: string) => {
    setDrafts((prev) => ({ ...prev, [key]: raw }));
    const hex = normalizeHex(raw);
    if (!hex) {
      setFieldError(t('invalidField', { field: t(key) }));
      setToast(null);
      return;
    }
    setFieldError(null);
    setPalette((prev) => ({ ...prev, [key]: hex }));
  };

  const apply = () => {
    if (disabled || saving) return;
    const invalid = (Object.keys(drafts) as Array<FieldKey>).find((key) => normalizeHex(drafts[key]) === null);
    if (invalid) {
      setFieldError(t('invalidField', { field: t(invalid) }));
      return;
    }
    const valid: PaletteColors = {
      primary: normalizeHex(drafts.primary)!,
      background: normalizeHex(drafts.background)!,
      darkBackground: normalizeHex(drafts.darkBackground)!,
    };
    setPalette(valid);
    setFieldError(null);
    setToast(t('reloadToast'));
    onApply?.(valid);
  };

  const exportPalette = () => {
    const json = JSON.stringify(palette, null, 2);
    setImportText(json);
    onExport?.(json);
  };

  const importPalette = () => {
    if (disabled || saving) return;
    const parsed = parsePalette(importText);
    if (!parsed) {
      setFieldError(t('invalidImport'));
      setToast(null);
      return;
    }
    setPalette(parsed);
    setDrafts(parsed);
    setFieldError(null);
    setToast(t('reloadToast'));
    onImport?.(parsed);
  };

  const fields: Array<{ key: FieldKey; labelKey: string; part: string }> = [
    { key: 'primary', labelKey: 'primary', part: 'primary' },
    { key: 'background', labelKey: 'background', part: 'background' },
    { key: 'darkBackground', labelKey: 'darkBackground', part: 'dark' },
  ];

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="custom-theme-editor"
      data-part="root"
      data-state={states || undefined}
      role="group"
      aria-labelledby={labelId}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <h2 id={labelId} data-part="label" className={TITLE}>{label ?? t('label')}</h2>

      {fields.map(({ key, labelKey, part }) => (
        <div key={key} className={FIELD}>
          <label htmlFor={`${uid}-${key}`} data-part={`${part}-label`} className={LABEL}>{t(labelKey)}</label>
          <input
            id={`${uid}-${key}`}
            data-part={`${part}-input`}
            type="text"
            aria-label={t(labelKey)}
            aria-invalid={bad ? 'true' : undefined}
            aria-describedby={errorId}
            className={INPUT}
            value={drafts[key]}
            disabled={disabled || saving}
            onChange={(event) => editField(key, event.target.value)}
          />
        </div>
      ))}

      <div data-part="preview" className={PREVIEW} aria-label={t('previewLabel')}>
        <span className={SWATCH} style={{ backgroundColor: palette.primary }} aria-hidden="true" />
        <span className={SWATCH} style={{ backgroundColor: palette.background }} aria-hidden="true" />
        <span className={SWATCH} style={{ backgroundColor: palette.darkBackground }} aria-hidden="true" />
      </div>

      <div className={ACTIONS}>
        <button type="button" data-part="apply" className={BUTTON} disabled={disabled || saving} onClick={apply}>
          {saving ? t('saving') : t('apply')}
        </button>
        <button type="button" data-part="export-button" className={SECONDARY} disabled={disabled || saving} onClick={exportPalette}>
          {t('export')}
        </button>
      </div>

      <div className={FIELD}>
        <label htmlFor={`${uid}-import`} className={LABEL}>{t('importLabel')}</label>
        <textarea
          id={`${uid}-import`}
          data-part="import-input"
          aria-label={t('importLabel')}
          rows={3}
          className={TEXTAREA}
          value={importText}
          disabled={disabled || saving}
          onChange={(event) => setImportText(event.target.value)}
        />
        <button type="button" data-part="import-button" className={SECONDARY} disabled={disabled || saving} onClick={importPalette}>
          {t('import')}
        </button>
      </div>

      <p data-part="toast" role="status" aria-live="polite" hidden={!toast} className={TOAST}>{toast ?? ''}</p>
      <p id={errorId} data-part="error" role={bad ? 'alert' : undefined} hidden={!bad} className={ERROR}>{fieldError ?? error ?? ''}</p>
    </div>
  );
});
