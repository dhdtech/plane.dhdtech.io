/**
 * ThemePalette: custom theme palette editor with validation, presets, import/export and reset.
 */
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type HTMLAttributes,
} from 'react';
import { useTranslator } from '../messages';
import {
  applyPaletteNow,
  isHexColor,
  normalizeHex,
  parsePalette,
  persistPalette,
  readStoredPalette,
  serializePalette,
  type ThemePaletteValue,
} from '../theme-switcher/themeRuntime';
import { DEFAULT_PALETTE, PRESETS, type ThemePreset } from './presets';

export interface ThemePaletteProps extends Omit<HTMLAttributes<HTMLElement>, 'onReset'> {
  /** The current custom palette; null means no custom palette exists yet (first-use empty state). */
  palette?: ThemePaletteValue | null;
  /** Drives the first-use empty state independently of the stored palette. */
  empty?: boolean;
  /** An announced error message, driving the error state. */
  error?: string | null;
  /** An announced success message, driving the success state. */
  success?: string | null;
  onApply?: (palette: ThemePaletteValue) => void;
  onReset?: () => void;
  onCreate?: () => void;
  onSelectPreset?: (id: string) => void;
  onImport?: (palette: ThemePaletteValue) => void;
  onExport?: () => void;
}

type FieldKey = 'primary' | 'background' | 'darkPrimary' | 'darkBackground';
type Draft = Record<FieldKey, string>;

const FIELDS: Array<{ key: FieldKey; labelKey: string }> = [
  { key: 'primary', labelKey: 'primary' },
  { key: 'background', labelKey: 'background' },
  { key: 'darkPrimary', labelKey: 'darkPrimary' },
  { key: 'darkBackground', labelKey: 'darkBackground' },
];

const draftFromPalette = (palette: ThemePaletteValue): Draft => ({
  primary: palette.primary,
  background: palette.background,
  darkPrimary: palette.dark.primary,
  darkBackground: palette.dark.background,
});

const paletteFromDraft = (draft: Draft): ThemePaletteValue => ({
  primary: normalizeHex(draft.primary),
  background: normalizeHex(draft.background),
  dark: {
    primary: normalizeHex(draft.darkPrimary),
    background: normalizeHex(draft.darkBackground),
  },
});

const samePalette = (a: ThemePaletteValue | null, b: ThemePaletteValue | null): boolean =>
  a !== null &&
  b !== null &&
  a.primary === b.primary &&
  a.background === b.background &&
  a.dark.primary === b.dark.primary &&
  a.dark.background === b.dark.background;

const ROOT = 'flex w-full min-w-0 flex-col gap-4 ds-suspends';
const HEADER = 'flex flex-col gap-1';
const TITLE = 'm-0 text-heading text-text-heading';
const EMPTY = 'flex flex-col items-start gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3';
const LABEL = 'text-caption font-medium text-text-muted';
const SUMMARY = 'm-0 w-full break-words text-caption text-text-body';
const CONTENT = 'flex w-full min-w-0 flex-col gap-4';
const FIELD = 'flex w-full min-w-0 flex-col gap-1';
const FIELD_LABEL = 'w-full break-words text-caption font-medium text-text-body';
const CONTROL =
  'min-h-[var(--component-field-height)] w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-raised px-3 font-mono text-caption text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'aria-[invalid=true]:border-error';
const TEXTAREA = `${CONTROL} min-h-[calc(var(--component-field-height)*2)] py-2`;
const FIELD_ERROR = 'w-full break-words text-caption text-error';
const STATUS = 'w-full break-words text-caption text-success';
const BUTTON =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center gap-2 ' +
  'rounded-[var(--component-button-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 ' +
  'text-caption font-medium text-text-body hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'aria-[pressed=true]:border-surface-brand ' +
  'motion-safe:transition-[color,transform] motion-safe:duration-base motion-safe:ease-standard motion-safe:active:scale-[var(--motion-press-scale)]';
const PRIMARY_BUTTON = `${BUTTON} border-transparent bg-surface-brand text-text-on-brand hover:bg-brand-600`;
const ROW = 'flex w-full min-w-0 flex-wrap gap-2';

export const ThemePalette = forwardRef<HTMLElement, ThemePaletteProps>(function ThemePalette(
  {
    palette,
    empty = false,
    error = null,
    success = null,
    onApply,
    onReset,
    onCreate,
    onSelectPreset,
    onImport,
    onExport,
    className,
    'aria-label': ariaLabel,
    ...rest
  },
  ref,
) {
  const t = useTranslator('theme-palette');
  const baseId = useId();
  const errorId = `${baseId}-error`;
  const statusId = `${baseId}-status`;
  const ioId = `${baseId}-io`;
  const firstFieldRef = useRef<HTMLInputElement | null>(null);

  const initialRef = useRef<ThemePaletteValue | null | undefined>(undefined);
  if (initialRef.current === undefined) {
    initialRef.current = palette !== undefined ? palette : readStoredPalette();
  }
  const initial = initialRef.current;

  const [applied, setApplied] = useState<ThemePaletteValue | null>(initial);
  const [draft, setDraft] = useState<Draft>(() => draftFromPalette(initial ?? DEFAULT_PALETTE));
  const [ioText, setIoText] = useState<string>(() => serializePalette(initial ?? DEFAULT_PALETTE));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [importError, setImportError] = useState('');
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);

  const paletteSig = palette === undefined ? undefined : JSON.stringify(palette);

  // A palette prop change re-seeds the applied palette and the editing fields.
  useEffect(() => {
    if (palette === undefined) return;
    if (palette === null) {
      setApplied(null);
      return;
    }
    const parsed = parsePalette(palette);
    if (!parsed) return;
    setApplied(parsed);
    setDraft(draftFromPalette(parsed));
    setIoText(serializePalette(parsed));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- paletteSig tracks the prop's value
  }, [paletteSig]);

  // Paint the applied palette (the runtime keeps high contrast in charge and skips the custom paint).
  useEffect(() => {
    applyPaletteNow(applied);
  }, [applied]);

  // The create action reveals the editor and places focus in its first field.
  useEffect(() => {
    if (creating) firstFieldRef.current?.focus();
  }, [creating]);

  const noCustomPalette = empty || applied === null;
  const showEmpty = !creating && noCustomPalette;
  const alertMessage = error ?? importError;
  const statusMessage = success ?? status;
  const firstFieldError = FIELDS.map((field) => fieldErrors[field.key]).find((message) => message && message.length > 0) ?? '';
  const hasError = alertMessage.length > 0 || firstFieldError.length > 0;
  const rootState = [noCustomPalette ? 'empty' : '', hasError ? 'error' : '', statusMessage ? 'success' : '']
    .filter(Boolean)
    .join(' ');

  const defaultSummary = t('paletteSummary', {
    primary: DEFAULT_PALETTE.primary,
    background: DEFAULT_PALETTE.background,
    darkPrimary: DEFAULT_PALETTE.dark.primary,
    darkBackground: DEFAULT_PALETTE.dark.background,
  });

  const setField = (key: FieldKey, value: string) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setFieldErrors((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const handleApply = () => {
    const errors: Partial<Record<FieldKey, string>> = {};
    for (const field of FIELDS) {
      if (!isHexColor(draft[field.key])) errors[field.key] = t('invalidHex');
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setImportError('');
      setStatus('');
      return;
    }
    const next = paletteFromDraft(draft);
    setFieldErrors({});
    setImportError('');
    persistPalette(next);
    setApplied(next);
    setDraft(draftFromPalette(next));
    setIoText(serializePalette(next));
    setStatus(t('applied'));
    onApply?.(next);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleApply();
  };

  const handleCreate = () => {
    setCreating(true);
    setStatus('');
    onCreate?.();
  };

  const handleReset = () => {
    persistPalette(null);
    setApplied(null);
    setDraft(draftFromPalette(DEFAULT_PALETTE));
    setIoText(serializePalette(DEFAULT_PALETTE));
    setFieldErrors({});
    setImportError('');
    setCreating(false);
    setStatus(t('resetDone'));
    onReset?.();
  };

  const applyPreset = (preset: ThemePreset) => {
    const next = paletteFromDraft(draftFromPalette(preset.palette));
    setFieldErrors({});
    setImportError('');
    persistPalette(next);
    setApplied(next);
    setDraft(draftFromPalette(next));
    setIoText(serializePalette(next));
    setStatus(t('presetApplied', { name: t(preset.labelKey) }));
    onSelectPreset?.(preset.id);
  };

  const handleExport = () => {
    const json = serializePalette(applied ?? DEFAULT_PALETTE);
    setIoText(json);
    setImportError('');
    setStatus(t('exported'));
    onExport?.();
  };

  const handleImport = () => {
    let parsed: ThemePaletteValue | null = null;
    try {
      parsed = parsePalette(JSON.parse(ioText));
    } catch {
      parsed = null;
    }
    if (parsed === null) {
      setImportError(t('invalidImport'));
      setStatus('');
      return;
    }
    setFieldErrors({});
    setImportError('');
    persistPalette(parsed);
    setApplied(parsed);
    setDraft(draftFromPalette(parsed));
    setIoText(serializePalette(parsed));
    setStatus(t('imported'));
    onImport?.(parsed);
  };

  return (
    <section
      {...rest}
      ref={ref}
      role="region"
      aria-label={ariaLabel ?? t('region')}
      data-ui="theme-palette"
      data-part="root"
      data-state={rootState || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>
          {t('title')}
        </h2>
      </div>

      <div data-part="empty-state" hidden={!showEmpty} className={EMPTY}>
        <span data-part="label" className={LABEL}>
          {t('defaultPalette')}
        </span>
        <p data-part="palette-summary" className={SUMMARY}>
          {defaultSummary}
        </p>
        <button type="button" data-part="create" className={PRIMARY_BUTTON} onClick={handleCreate}>
          {t('create')}
        </button>
      </div>

      <div data-part="content" hidden={showEmpty} className={CONTENT}>
        <form className="flex w-full min-w-0 flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="flex w-full min-w-0 flex-col gap-3">
            {FIELDS.map((field, index) => {
              const id = `${baseId}-${field.key}`;
              const fieldErrorId = `${id}-error`;
              const message = fieldErrors[field.key];
              return (
                <div key={field.key} data-part="field" className={FIELD}>
                  <label data-part="field-label" htmlFor={id} className={FIELD_LABEL}>
                    {t(field.labelKey)}
                  </label>
                  <input
                    ref={index === 0 ? firstFieldRef : undefined}
                    id={id}
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    spellCheck={false}
                    data-part="control"
                    className={CONTROL}
                    value={draft[field.key]}
                    aria-invalid={message ? true : undefined}
                    aria-describedby={message ? fieldErrorId : undefined}
                    onChange={(event) => setField(field.key, event.target.value)}
                  />
                  <span
                    id={fieldErrorId}
                    data-part="field-error"
                    role="alert"
                    hidden={!message}
                    className={FIELD_ERROR}
                  >
                    {message}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex w-full min-w-0 flex-col gap-2">
            <span data-part="caption" className={LABEL}>
              {t('presets')}
            </span>
            <div className={ROW}>
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-part="preset"
                  aria-pressed={samePalette(applied, preset.palette)}
                  className={BUTTON}
                  onClick={() => applyPreset(preset)}
                >
                  {t(preset.labelKey)}
                </button>
              ))}
            </div>
          </div>

          <div data-part="actions" className={ROW}>
            <button
              type="submit"
              data-part="apply"
              className={PRIMARY_BUTTON}
              onClick={(event) => {
                event.preventDefault();
                handleApply();
              }}
            >
              {t('apply')}
            </button>
            <button type="button" data-part="reset" className={BUTTON} onClick={handleReset}>
              {t('reset')}
            </button>
          </div>

          <div className="flex w-full min-w-0 flex-col gap-2">
            <label data-part="field-label" htmlFor={ioId} className={FIELD_LABEL}>
              {t('importLabel')}
            </label>
            <textarea
              id={ioId}
              data-part="import-control"
              className={TEXTAREA}
              rows={4}
              spellCheck={false}
              value={ioText}
              aria-invalid={importError || error ? true : undefined}
              aria-describedby={importError || error ? errorId : undefined}
              onChange={(event) => setIoText(event.target.value)}
            />
            <div className={ROW}>
              <button type="button" data-part="import" className={BUTTON} onClick={handleImport}>
                {t('import')}
              </button>
              <button type="button" data-part="export" className={BUTTON} onClick={handleExport}>
                {t('export')}
              </button>
            </div>
          </div>
        </form>
      </div>

      <span id={errorId} data-part="error" role="alert" hidden={!alertMessage} className={FIELD_ERROR}>
        {alertMessage}
      </span>
      <span id={statusId} data-part="status" role="status" aria-live="polite" className={STATUS}>
        {statusMessage}
      </span>
    </section>
  );
});
