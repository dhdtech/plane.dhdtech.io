/** Label picker with search, chips, inline creation, color validation and permission gating. */
import { forwardRef, useId, useState, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';

export interface LabelOption {
  id: string;
  name: string;
  color: string;
}

export interface LabelPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  labels?: Array<LabelOption> | null;
  value?: Array<string> | null;
  /** Project permission: when false inline creation is unavailable while existing labels stay. */
  createPermission?: boolean;
  /** Host create-label toggle; when false inline creation is hidden. */
  allowCreate?: boolean;
  creating?: boolean;
  disabled?: boolean;
  loading?: boolean;
  empty?: boolean;
  error?: string | null;
  maxSelections?: number | null;
  onChange?: (ids: Array<string>) => void;
  onCreate?: (label: LabelOption) => void;
  onCreateOpenChange?: (open: boolean) => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body';
const SEARCH =
  'block w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 py-2 min-h-[var(--component-field-height)] text-body text-text-body outline-none ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const LIST = 'flex w-full min-w-0 flex-col gap-1';
const ITEM =
  'flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-start text-body text-text-body hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const CHIP = 'inline-flex h-[var(--component-chip-height)] max-w-full items-center gap-1 rounded-[var(--component-badge-radius)] bg-surface-selected px-2 text-caption text-text-body';
const DOT = 'inline-block size-[var(--size-4)] shrink-0 rounded-full border-[length:var(--border-width-hairline)] border-border-default';
const MUTED = 'm-0 px-2 text-caption text-text-muted';
const CREATE_ROW =
  'inline-flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2 text-start text-caption text-text-link underline ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const CREATE_FORM = 'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-2';
const CREATE_FIELD =
  'block w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-2 py-1 min-h-[var(--component-field-height)] text-caption text-text-body outline-none';
const CREATE_BUTTON =
  'inline-flex min-h-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-0 bg-surface-brand px-3 text-caption font-medium text-text-on-brand ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const ERROR = 'm-0 text-caption text-error';

function normalizeColor(input: string): string | null {
  const raw = input.trim();
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
  if (!match) return null;
  const hex = match[1]!.toLowerCase();
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
  return `#${full}`;
}

function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export const LabelPicker = forwardRef<HTMLDivElement, LabelPickerProps>(function LabelPicker(
  {
    labels = null,
    value = null,
    createPermission = true,
    allowCreate = true,
    creating = false,
    disabled = false,
    loading = false,
    empty = false,
    error = null,
    maxSelections = null,
    onChange,
    onCreate,
    onCreateOpenChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('label-picker');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [items, setItems] = useState<Array<LabelOption>>(labels ?? []);
  const [selected, setSelected] = useState<Array<string>>(value ?? []);
  const [query, setQuery] = useState('');
  const [innerCreating, setInnerCreating] = useState(false);
  const [name, setName] = useState('New label');
  const [colorText, setColorText] = useState('#2563eb');
  const [notice, setNotice] = useState<string | null>(null);

  const isCreating = creating || innerCreating;
  const normalized = normalizeColor(colorText) ?? '#2563eb';
  const filtered = items.filter((label) => fold(label.name).includes(fold(query.trim())));
  const sealed = disabled || loading;
  const isEmpty = empty || filtered.length === 0;
  const bad = Boolean(error || notice);
  const states = [sealed ? 'disabled' : '', loading ? 'loading' : '', bad ? 'error' : '', isEmpty ? 'empty' : ''].filter(Boolean).join(' ');
  const listId = `${uid}-list`;
  const createErrorId = `${uid}-create-error`;

  const toggleLabel = (id: string) => {
    if (sealed) return;
    const already = selected.includes(id);
    if (!already && maxSelections != null && selected.length >= maxSelections) {
      setNotice(t('maxSelections', { max: maxSelections }));
      return;
    }
    const next = already ? selected.filter((x) => x !== id) : [...selected, id];
    setSelected(next);
    setNotice(null);
    onChange?.(next);
  };

  const submitCreate = () => {
    if (sealed || !createPermission || !allowCreate) return;
    const trimmed = name.trim();
    if (trimmed === '') { setNotice(t('nameRequired')); return; }
    if (items.some((label) => fold(label.name) === fold(trimmed))) { setNotice(t('duplicate')); return; }
    const h = normalizeColor(colorText);
    if (!h) { setNotice(t('invalidColor')); return; }
    const created: LabelOption = { id: `label-${Date.now()}-${items.length}`, name: trimmed, color: h };
    setItems((prev) => [...prev, created]);
    setNotice(null);
    onCreate?.(created);
  };

  const openCreate = () => {
    if (sealed || !createPermission || !allowCreate) return;
    const next = !isCreating;
    setInnerCreating(next);
    onCreateOpenChange?.(next);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="label-picker"
      data-part="root"
      data-state={states || undefined}
      role="group"
      aria-label={t('listLabel')}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <input
        data-part="search"
        type="search"
        inputMode="search"
        aria-label={t('searchLabel')}
        aria-controls={listId}
        placeholder={t('searchPlaceholder')}
        className={SEARCH}
        value={query}
        disabled={sealed}
        onChange={(event) => setQuery(event.target.value)}
      />

      {selected.length > 0 ? (
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
          {selected.map((id) => {
            const label = items.find((item) => item.id === id);
            if (!label) return null;
            return (
              <span key={id} data-part="chip" className={CHIP}>
                <span className={DOT} style={{ backgroundColor: label.color }} aria-hidden="true" />
                <span className="min-w-0 truncate">{label.name}</span>
              </span>
            );
          })}
        </div>
      ) : null}

      <div id={listId} data-part="list" role="group" aria-label={t('listLabel')} className={LIST}>
        {filtered.map((label) => {
          const chosen = selected.includes(label.id);
          return (
            <button
              key={label.id}
              type="button"
              data-part="item"
              data-selected={chosen ? 'true' : 'false'}
              aria-pressed={chosen}
              className={[ITEM, chosen ? 'bg-surface-selected' : ''].join(' ')}
              disabled={sealed}
              onClick={() => toggleLabel(label.id)}
            >
              <span className={DOT} style={{ backgroundColor: label.color }} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{label.name}</span>
            </button>
          );
        })}
      </div>
      <p data-part="empty" role="status" hidden={!isEmpty} className={MUTED}>
        {loading ? t('loading') : query.trim() !== '' ? t('noResults', { query: query.trim() }) : t('empty')}
      </p>

      <button
        type="button"
        data-part="create-row"
        className={CREATE_ROW}
        hidden={!createPermission || !allowCreate}
        disabled={sealed}
        onClick={openCreate}
      >
        {createPermission && allowCreate ? t('createRow', { query: query.trim() }) : t('noPermission')}
      </button>

      <div data-part="create-form" hidden={!createPermission || !allowCreate || !isCreating} className={CREATE_FORM}>
        <input
          data-part="create-name"
          type="text"
          aria-label={t('nameLabel')}
          placeholder={t('namePlaceholder')}
          aria-describedby={createErrorId}
          aria-invalid={bad ? 'true' : undefined}
          className={CREATE_FIELD}
          value={name}
          disabled={sealed}
          onChange={(event) => setName(event.target.value)}
        />
        <div className="flex w-full min-w-0 items-center gap-2">
          <span data-part="create-dot" className={DOT} style={{ backgroundColor: normalized }} aria-hidden="true" />
          <input
            data-part="create-color"
            type="color"
            aria-label={t('colorLabel')}
            className="size-[var(--component-field-height)] cursor-pointer rounded-md border-0 bg-transparent"
            value={normalized}
            disabled={sealed}
            onChange={(event) => { setColorText(event.target.value); setNotice(null); }}
          />
          <input
            data-part="create-hex"
            type="text"
            aria-label={t('hexLabel')}
            placeholder="#2563eb"
            aria-describedby={createErrorId}
            aria-invalid={bad ? 'true' : undefined}
            className={CREATE_FIELD}
            value={colorText}
            disabled={sealed}
            onChange={(event) => { setColorText(event.target.value); setNotice(null); }}
          />
        </div>
        <p id={createErrorId} data-part="create-error" role={bad ? 'alert' : undefined} hidden={!bad} className={ERROR}>{notice ?? error ?? ''}</p>
        <button type="button" data-part="create-submit" className={CREATE_BUTTON} disabled={sealed} onClick={submitCreate}>
          {t('createLabel')}
        </button>
      </div>
    </div>
  );
});
