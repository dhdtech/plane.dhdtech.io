/** Image and cover picker with stock/built-in/upload tabs, validation, drag and drop, progress and crop. */
import { forwardRef, useId, useRef, useState, type DragEvent, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';

export interface ImageAsset {
  id: string;
  label: string;
  url: string;
}

export interface ImageFile {
  name: string;
  size: number;
  type: string;
}

export interface CropBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImagePickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  context?: 'cover' | 'user' | 'workspace' | 'project' | 'page-logo';
  tab?: 'stock' | 'built-in' | 'upload';
  value?: ImageAsset | null;
  assets?: Array<ImageAsset> | null;
  builtIn?: Array<ImageAsset> | null;
  file?: ImageFile | null;
  accept?: string;
  /** Declared maximum upload size in bytes; default 5 MiB (owned assumption where the host sets none). */
  maxBytes?: number;
  progress?: number;
  disabled?: boolean;
  loading?: boolean;
  error?: string | null;
  label?: string | null;
  onSelect?: (asset: ImageAsset) => void;
  onTabChange?: (tab: string) => void;
  onUpload?: (file: ImageFile) => void;
  onRetry?: () => void;
  onCropConfirm?: (crop: CropBox) => void;
  onCropCancel?: () => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3 text-text-body';
const TITLE = 'm-0 text-caption font-medium text-text-heading';
const TABS = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const TAB =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 text-caption text-text-body ' +
  'aria-selected:bg-surface-selected disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const GRID = 'flex w-full min-w-0 flex-wrap gap-2';
const THUMB =
  'inline-flex min-h-[var(--component-field-height)] cursor-pointer flex-col items-center gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2 text-caption text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const DROPZONE =
  'flex w-full min-w-0 flex-col items-center justify-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-dashed border-border-default bg-surface-sunken p-4 text-caption text-text-muted min-h-[var(--component-field-height)]';
const ACTION =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-caption text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const PRIMARY = ACTION + ' border-transparent bg-surface-brand text-text-on-brand';
const PROGRESS = 'h-[var(--size-2)] w-full overflow-hidden rounded-full bg-surface-sunken';
const BAR = 'h-full rounded-full bg-surface-brand';
const MESSAGE = 'm-0 text-caption text-text-muted';
const ERROR = 'm-0 text-caption text-error';
const CROP_MODAL = 'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3';
const CROP_AREA = 'flex h-[var(--size-widget-max)] w-full items-center justify-center rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken text-caption text-text-muted';

export const ImagePicker = forwardRef<HTMLDivElement, ImagePickerProps>(function ImagePicker(
  {
    context = 'cover',
    tab = 'stock',
    value = null,
    assets = null,
    builtIn = null,
    file = null,
    accept = 'image/png,image/jpeg',
    maxBytes = 5 * 1024 * 1024,
    progress = 0,
    disabled = false,
    loading = false,
    error = null,
    label = null,
    onSelect,
    onTabChange,
    onUpload,
    onRetry,
    onCropConfirm,
    onCropCancel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('image-picker');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [innerTab, setInnerTab] = useState<'stock' | 'built-in' | 'upload'>(tab);
  const [selected, setSelected] = useState<ImageAsset | null>(value);
  const [pending, setPending] = useState<ImageFile | null>(file);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const stock = assets ?? [];
  const built = builtIn ?? [];
  const activeTab = innerTab;
  const sealed = disabled || loading;
  const bad = Boolean(error || uploadError);
  const states = [sealed ? 'disabled' : '', loading ? 'loading' : '', bad ? 'error' : ''].filter(Boolean).join(' ');
  const describedBy = `${uid}-error`;
  const title = label ?? t(context === 'page-logo' ? 'pageLogo' : context);

  const validate = (candidate: ImageFile): string | null => {
    const allowed = accept.split(',').map((part) => part.trim().toLowerCase()).filter(Boolean);
    const type = candidate.type.toLowerCase();
    if (allowed.length > 0 && !allowed.some((rule) => (rule.endsWith('/*') ? type.startsWith(rule.slice(0, -1)) : rule === type))) {
      return t('unsupportedType', { type: candidate.type });
    }
    if (candidate.size > maxBytes) {
      const mb = (maxBytes / (1024 * 1024)).toFixed(1);
      return t('oversize', { max: mb });
    }
    return null;
  };

  const acceptFile = (candidate: ImageFile) => {
    if (sealed) return;
    const problem = validate(candidate);
    if (problem) {
      setUploadError(problem);
      return;
    }
    setUploadError(null);
    setUploaded(false);
    setPending(candidate);
  };

  const upload = () => {
    if (sealed || !pending) return;
    const problem = validate(pending);
    if (problem) {
      setUploadError(problem);
      return;
    }
    setUploadError(null);
    onUpload?.(pending);
  };

  const pickAsset = (asset: ImageAsset) => {
    if (sealed) return;
    setSelected(asset);
    setUploadError(null);
    onSelect?.(asset);
  };

  const switchTab = (next: 'stock' | 'built-in' | 'upload') => {
    setInnerTab(next);
    onTabChange?.(next);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) acceptFile({ name: dropped.name, size: dropped.size, type: dropped.type });
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="image-picker"
      data-part="root"
      data-state={states || undefined}
      data-context={context}
      data-tab={activeTab}
      role="group"
      aria-label={title}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <h2 data-part="label" className={TITLE}>{title}</h2>

      <div className={TABS} role="tablist" aria-label={t('sourceLabel')}>
        {(['stock', 'built-in', 'upload'] as const).map((source) => (
          <button
            key={source}
            type="button"
            role="tab"
            data-part="tab"
            data-tab={source}
            aria-selected={activeTab === source}
            className={TAB}
            disabled={sealed}
            onClick={() => switchTab(source)}
          >
            {t(source === 'built-in' ? 'builtInTab' : source === 'stock' ? 'stockTab' : 'uploadTab')}
          </button>
        ))}
      </div>

      <div className={GRID} hidden={activeTab !== 'stock'}>
        {stock.map((asset) => (
          <button
            key={asset.id}
            type="button"
            data-part="thumb"
            data-value={asset.id}
            aria-pressed={selected?.id === asset.id}
            className={THUMB}
            disabled={sealed}
            onClick={() => pickAsset(asset)}
          >
            <Icon name="image" size="md" aria-hidden="true" />
            <span className="max-w-full truncate">{asset.label}</span>
          </button>
        ))}
      </div>
      <div className={GRID} hidden={activeTab !== 'built-in'}>
        {built.map((asset) => (
          <button
            key={asset.id}
            type="button"
            data-part="thumb"
            data-value={asset.id}
            aria-pressed={selected?.id === asset.id}
            className={THUMB}
            disabled={sealed}
            onClick={() => pickAsset(asset)}
          >
            <Icon name="image" size="md" aria-hidden="true" />
            <span className="max-w-full truncate">{asset.label}</span>
          </button>
        ))}
      </div>

      <div
        data-part="dropzone"
        className={DROPZONE}
        hidden={activeTab !== 'upload'}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
      >
        <Icon name="upload" size="md" aria-hidden="true" />
        <span>{t('dropHint')}</span>
        <input
          ref={inputRef}
          data-part="file-input"
          type="file"
          accept={accept}
          aria-describedby={describedBy}
          disabled={sealed}
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            if (chosen) acceptFile({ name: chosen.name, size: chosen.size, type: chosen.type });
          }}
        />
        <button type="button" data-part="browse" className={ACTION} disabled={sealed} onClick={() => inputRef.current?.click()}>
          {t('browse')}
        </button>
      </div>

      <p data-part="empty" role="status" hidden={activeTab === 'stock' ? stock.length > 0 : activeTab === 'built-in' ? built.length > 0 : true} className={MESSAGE}>
        {activeTab === 'upload' ? '' : t('empty')}
      </p>

      <div className="flex w-full min-w-0 items-center gap-2">
        <button type="button" data-part="upload-action" className={PRIMARY} disabled={sealed || !pending} onClick={upload}>
          {loading ? t('uploading') : t('upload')}
        </button>
        <button type="button" data-part="retry" className={ACTION} hidden={!bad} disabled={sealed} onClick={() => onRetry?.()}>
          {t('retry')}
        </button>
        <button type="button" data-part="crop-open" className={ACTION} disabled={sealed || !pending} onClick={() => setCropOpen(true)}>
          {t('crop')}
        </button>
      </div>

      <div data-part="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, Math.min(100, progress))} aria-label={t('progressLabel')}>
        <div className={PROGRESS}>
          <div className={BAR} style={{ width: `${Math.max(0, Math.min(100, progress))}%`, backgroundColor: 'var(--color-surface-brand)' }} />
        </div>
        <span className="text-caption text-text-muted">{uploaded ? t('uploaded') : `${Math.max(0, Math.min(100, progress))}%`}</span>
      </div>

      <p id={describedBy} data-part="upload-error" role={bad ? 'alert' : undefined} hidden={!bad} className={ERROR}>{uploadError ?? error ?? ''}</p>

      <div data-part="crop-modal" hidden={!cropOpen} className={CROP_MODAL} role="group" aria-label={t('cropLabel')}>
        <div data-part="crop-area" className={CROP_AREA}>{t('cropHint')}</div>
        <div className="flex w-full min-w-0 items-center justify-end gap-2">
          <button type="button" data-part="crop-cancel" className={ACTION} onClick={() => { setCropOpen(false); onCropCancel?.(); }}>
            {t('cancel')}
          </button>
          <button type="button" data-part="crop-confirm" className={PRIMARY} onClick={() => { setCropOpen(false); setUploaded(true); onCropConfirm?.({ x: 0, y: 0, width: 1, height: 1 }); }}>
            {t('confirmCrop')}
          </button>
        </div>
      </div>
    </div>
  );
});
