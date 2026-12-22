/** Combined emoji and icon picker with search, categories, skin tone, preset/hex colors and contrast note. */
import { forwardRef, useEffect, useId, useState, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';

export interface EmojiEntry {
  char: string;
  name: string;
  category: string;
}

export interface EmojiIconPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSelect'> {
  tab?: 'emoji' | 'icon';
  value?: string | null;
  skinTone?: string;
  color?: string;
  presets?: Array<string> | null;
  emojis?: Array<EmojiEntry> | null;
  icons?: Array<string> | null;
  disabled?: boolean;
  error?: string | null;
  onSelect?: (value: string) => void;
  onColorChange?: (color: string) => void;
  onTabChange?: (tab: 'emoji' | 'icon') => void;
}

const DEFAULT_EMOJIS: Array<EmojiEntry> = [
  { char: '✅', name: 'Check mark', category: 'symbols' },
  { char: '🎉', name: 'Party popper', category: 'objects' },
  { char: '🔥', name: 'Fire', category: 'objects' },
  { char: '😀', name: 'Grinning face', category: 'smileys' },
  { char: '🚀', name: 'Rocket', category: 'objects' },
  { char: '🐛', name: 'Bug', category: 'nature' },
];
const DEFAULT_ICONS = ['circle', 'check', 'calendar', 'clock', 'star', 'folder', 'shield', 'globe'];
const DEFAULT_PRESETS = ['#0f766e', '#2563eb', '#7c3aed', '#dc2626', '#f59e0b'];
const SKIN_TONES = ['', '🏻', '🏼', '🏽', '🏾', '🏿'];

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3 text-text-body';
const TABS = 'flex w-full min-w-0 items-center gap-2';
const TAB =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 text-caption text-text-body ' +
  'aria-pressed:bg-surface-selected disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const SEARCH =
  'block w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 py-2 min-h-[var(--component-field-height)] text-body text-text-body outline-none';
const GRID = 'flex w-full min-w-0 flex-wrap gap-1';
const OPTION =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-body text-text-body aria-pressed:bg-surface-selected disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const PREVIEW = 'inline-flex min-h-[var(--component-field-height)] items-center gap-2 rounded-md bg-surface-sunken px-3 text-body';
const SWATCH = 'inline-flex size-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-full border-[length:var(--border-width-hairline)] border-border-default';
const NOTE = 'm-0 text-caption text-warning';
const ERROR = 'm-0 text-caption text-error';

function normalizeHex(input: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!match) return null;
  const h = match[1]!.toLowerCase();
  return `#${h.length === 3 ? h.split('').map((c) => c + c).join('') : h}`;
}

/** WCAG relative luminance of a hex colour. */
function luminance(hex: string): number {
  const h = normalizeHex(hex) ?? '#000000';
  const rgb = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
}

function contrastOnWhite(hex: string): number {
  const l = luminance(hex);
  return (1.05) / (l + 0.05);
}

export const EmojiIconPicker = forwardRef<HTMLDivElement, EmojiIconPickerProps>(function EmojiIconPicker(
  {
    tab: tabProp = 'emoji',
    value = null,
    skinTone: toneProp = '',
    color: colorProp = '#0f766e',
    presets = null,
    emojis = null,
    icons = null,
    disabled = false,
    error = null,
    onSelect,
    onColorChange,
    onTabChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('emoji-icon-picker');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [tab, setTab] = useState<'emoji' | 'icon'>(tabProp);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [tone, setTone] = useState(toneProp);
  const [color, setColor] = useState(colorProp);
  const [hexText, setHexText] = useState(colorProp);
  const [colorError, setColorError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(value);
  const list = emojis ?? DEFAULT_EMOJIS;
  const iconList = icons ?? DEFAULT_ICONS;
  const swatches = presets ?? DEFAULT_PRESETS;

  useEffect(() => { setTab(tabProp); }, [tabProp]);
  useEffect(() => { setTone(toneProp); }, [toneProp]);
  useEffect(() => { setColor(colorProp); setHexText(colorProp); }, [colorProp]);

  const categories = Array.from(new Set(list.map((e) => e.category)));
  const folded = query.trim().toLowerCase();
  const shownEmojis = list.filter((e) => (category === 'all' || e.category === category) && (folded === '' || e.name.toLowerCase().includes(folded)));
  const shownIcons = iconList.filter((name) => folded === '' || name.toLowerCase().includes(folded));
  const bad = Boolean(error || colorError);
  const states = [disabled ? 'disabled' : '', bad ? 'error' : ''].filter(Boolean).join(' ');
  const errorId = `${uid}-color-error`;
  const ratio = contrastOnWhite(color);
  const lowContrast = ratio < 4.5;
  const previewChar = (selected && list.some((e) => e.char === selected) ? selected : list[0]?.char ?? '✅') + (tone ? (list.some((e) => e.char === selected) ? tone : '') : '');
  const previewIcon = selected && iconList.includes(selected) ? selected : iconList[0] ?? 'circle';

  const switchTab = (next: 'emoji' | 'icon') => {
    setTab(next);
    onTabChange?.(next);
  };

  const chooseColor = (next: string) => {
    const hex = normalizeHex(next);
    if (!hex) return;
    setColor(hex);
    setHexText(hex);
    setColorError(null);
    onColorChange?.(hex);
  };

  const applyHex = (next: string) => {
    setHexText(next);
    const hex = normalizeHex(next);
    if (!hex) {
      setColorError(t('invalidHex'));
      return;
    }
    setColorError(null);
    setColor(hex);
    onColorChange?.(hex);
  };

  const pickOption = (next: string) => {
    setSelected(next);
    onSelect?.(next);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="emoji-icon-picker"
      data-part="root"
      data-state={states || undefined}
      data-tab={tab}
      role="group"
      aria-label={t('tabsLabel')}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div className={TABS} role="tablist" aria-label={t('tabsLabel')}>
        <button type="button" role="tab" data-part="tab" data-tab="emoji" aria-selected={tab === 'emoji'} aria-pressed={tab === 'emoji'} className={TAB} disabled={disabled} onClick={() => switchTab('emoji')}>
          {t('emojiTab')}
        </button>
        <button type="button" role="tab" data-part="tab" data-tab="icon" aria-selected={tab === 'icon'} aria-pressed={tab === 'icon'} className={TAB} disabled={disabled} onClick={() => switchTab('icon')}>
          {t('iconTab')}
        </button>
      </div>

      <input
        data-part="search"
        type="search"
        inputMode="search"
        aria-label={t('searchLabel')}
        placeholder={t('searchPlaceholder')}
        className={SEARCH}
        value={query}
        disabled={disabled}
        onChange={(event) => setQuery(event.target.value)}
      />

      <span data-part="preview" className={PREVIEW} aria-live="polite">
        {tab === 'emoji' ? (
          <span className="text-body">{previewChar}</span>
        ) : (
          <span style={{ color }} className="inline-flex items-center">
            <Icon name={previewIcon} size="md" aria-hidden="true" />
          </span>
        )}
        <span className="text-caption text-text-muted">{tab === 'emoji' ? t('previewEmoji') : t('previewIcon')}</span>
      </span>

      <div className="flex w-full min-w-0 flex-wrap gap-2" hidden={tab !== 'emoji'}>
        {['all', ...categories].map((cat) => (
          <button
            key={cat}
            type="button"
            data-part="category"
            data-category={cat}
            aria-pressed={category === cat}
            className={TAB}
            disabled={disabled}
            onClick={() => setCategory(cat)}
          >
            {cat === 'all' ? t('allCategories') : cat}
          </button>
        ))}
      </div>
      <div className={GRID} hidden={tab !== 'emoji'}>
        {shownEmojis.map((e) => (
          <button
            key={`${e.category}-${e.name}`}
            type="button"
            data-part="emoji"
            data-emoji={e.char}
            aria-label={e.name}
            aria-pressed={selected === e.char}
            className={OPTION}
            disabled={disabled}
            onClick={() => pickOption(e.char)}
          >
            {e.char}
          </button>
        ))}
      </div>
      <div className="flex w-full min-w-0 flex-wrap gap-2" hidden={tab !== 'emoji'}>
        {SKIN_TONES.map((skin) => (
          <button
            key={skin || 'default'}
            type="button"
            data-part="skin-tone"
            data-tone={skin || 'default'}
            aria-label={skin === '' ? t('defaultTone') : t('toneNamed', { tone: skin })}
            aria-pressed={tone === skin}
            className={TAB}
            disabled={disabled}
            onClick={() => setTone(skin)}
          >
            {skin === '' ? t('defaultTone') : `✋${skin}`}
          </button>
        ))}
      </div>

      <div className={GRID} hidden={tab !== 'icon'}>
        {shownIcons.map((name) => (
          <button
            key={name}
            type="button"
            data-part="icon-option"
            data-icon={name}
            aria-label={name}
            aria-pressed={selected === name}
            className={OPTION}
            disabled={disabled}
            onClick={() => pickOption(name)}
          >
            <Icon name={name} size="md" aria-hidden="true" />
          </button>
        ))}
      </div>

      <div className="flex w-full min-w-0 flex-col gap-2">
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
          <span data-part="color-preview" className="inline-flex size-[var(--component-field-height)] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default" style={{ color }} aria-hidden="true">
            <Icon name={previewIcon} size="md" aria-hidden="true" />
          </span>
          {swatches.map((preset) => (
            <button
              key={preset}
              type="button"
              data-part="swatch"
              data-color={preset}
              aria-label={t('presetNamed', { color: preset })}
              aria-pressed={normalizeHex(preset) === normalizeHex(color)}
              className={SWATCH}
              style={{ backgroundColor: preset }}
              disabled={disabled}
              onClick={() => chooseColor(preset)}
            />
          ))}
        </div>
        <div className="flex w-full min-w-0 items-center gap-2">
          <input
            data-part="color-input"
            type="color"
            aria-label={t('colorInputLabel')}
            className="size-[var(--component-field-height)] cursor-pointer rounded-md border-0 bg-transparent"
            value={normalizeHex(color) ?? '#0f766e'}
            disabled={disabled}
            onChange={(event) => chooseColor(event.target.value)}
          />
          <input
            data-part="hex-input"
            type="text"
            aria-label={t('hexLabel')}
            placeholder="#0f766e"
            aria-describedby={errorId}
            aria-invalid={bad ? 'true' : undefined}
            className={SEARCH}
            value={hexText}
            disabled={disabled}
            onChange={(event) => applyHex(event.target.value)}
          />
        </div>
      </div>

      <p data-part="note" role="status" hidden={!lowContrast} className={NOTE}>
        {lowContrast ? t('contrastNote', { ratio: ratio.toFixed(2) }) : ''}
      </p>
      <p id={errorId} data-part="color-error" role={bad ? 'alert' : undefined} hidden={!bad} className={ERROR}>{colorError ?? error ?? ''}</p>
    </div>
  );
});
