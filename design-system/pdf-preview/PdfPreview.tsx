/**
 * PDF preview dialog with pagination, zoom and lazy page rendering.
 */
import { forwardRef, useCallback, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { translatorFor } from '../messages';

// Worker file ships with the package, resolved through the bundler, not a CDN.
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

export interface PdfPreviewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onError'> {
  src: string;
  title?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onRetry?: () => void;
}

type Status = 'loading' | 'ready' | 'error';

const LAYER = 'fixed inset-0 z-[var(--layer-dialog)]';
const ROOT = 'relative flex h-full w-full items-stretch sm:items-center sm:justify-center sm:p-6';
const SCRIM = 'absolute inset-0 bg-[var(--color-scrim)]';
const PANEL =
  'relative z-[var(--layer-sticky)] flex h-full w-full flex-col overflow-hidden bg-surface-raised text-text-body ' +
  'shadow-lg sm:h-[var(--component-sheet-height-max)] sm:max-w-[var(--component-dialog-width-lg)] sm:rounded-lg sm:border-[length:var(--border-width-hairline)] sm:border-border-default';
const HEADER =
  'flex shrink-0 items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-4 ' +
  'pt-[env(safe-area-inset-top)] pb-2 min-h-[var(--component-header-height)]';
const FOOTER =
  'flex shrink-0 flex-wrap items-center justify-between gap-2 border-t-[length:var(--border-width-hairline)] border-border-default px-4 py-2 ' +
  'pb-[calc(env(safe-area-inset-bottom)+var(--space-2))]';
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export const PdfPreview = forwardRef<HTMLDivElement, PdfPreviewProps>(function PdfPreview(
  { src, title, open, onOpenChange, onRetry, className, ...rest },
  ref,
) {
  const t = translatorFor('pdf-preview');
  const titleId = useId();
  // Open-state ownership is decided once, from whether open was passed.
  const ownsOpen = useRef(open === undefined).current;
  const [uncontrolled, setUncontrolled] = useState(false);
  const isOpen = ownsOpen ? uncontrolled : Boolean(open);

  const [status, setStatus] = useState<Status>('loading');
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  // Panel travels in on open and out on close; gated under reduced motion.
  const [entered, setEntered] = useState(false);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  // Focus lands on the previously focused node when no trigger is drawn.
  const openerRef = useRef<HTMLElement | null>(null);

  // Re-request on src or retry, so the frame always starts busy.
  useEffect(() => {
    setStatus('loading');
    setPage(1);
    setNumPages(0);
  }, [src, attempt]);

  const setOpen = useCallback(
    (next: boolean) => {
      if (ownsOpen) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [ownsOpen, onOpenChange],
  );

  // Close returns focus to the trigger, or else the node that opened it.
  const close = useCallback(() => {
    setOpen(false);
    (triggerRef.current ?? openerRef.current)?.focus();
  }, [setOpen]);

  // Lock page scroll while open and restore the previous value.
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  // Escape closes from anywhere inside the layer.
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, close]);

  // Focus enters the modal on open, and Tab is trapped inside it.
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const panel = panelRef.current;
    if (!triggerRef.current) openerRef.current = document.activeElement as HTMLElement | null;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !panel) return;
      const controls = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.tabIndex !== -1);
      if (controls.length === 0) return;
      const edge = event.shiftKey ? controls[0] : controls[controls.length - 1];
      if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? controls[controls.length - 1] : controls[0]).focus();
      }
    };
    document.addEventListener('keydown', trap);
    return () => document.removeEventListener('keydown', trap);
  }, [isOpen]);

  useEffect(() => {
    const node = scrollerRef.current;
    if (!isOpen || !node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setViewportWidth(entry.contentRect.width));
    observer.observe(node);
    setViewportWidth(node.clientWidth);
    return () => observer.disconnect();
  }, [isOpen, status]);

  // Open drives the entrance transition from the off-position.
  useEffect(() => {
    if (!isOpen) {
      setEntered(false);
      return;
    }
    setEntered(true);
  }, [isOpen]);

  const loading = status === 'loading';
  const pageWidth = Math.max(160, Math.round((viewportWidth || 320) * zoom));
  // Visible page and its neighbours; long documents render lazily.
  const rendered = numPages ? [page - 1, page, page + 1].filter((n) => n >= 1 && n <= numPages) : [1];

  const state = [isOpen ? 'open' : 'closed', loading ? 'loading' : '', status === 'error' ? 'error' : ''].filter(Boolean).join(' ');

  const download = () => {
    const anchor = document.createElement('a');
    anchor.href = src;
    anchor.download = title ?? '';
    anchor.rel = 'noopener';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
  };

  const trigger = ownsOpen ? (
    <Button
      ref={triggerRef}
      data-part="trigger"
      data-part-label=""
      variant="outline"
      className="px-4 cursor-pointer"
      onActivate={() => setOpen(true)}
    >
      <span className="whitespace-nowrap">{t('open')}</span>
    </Button>
  ) : null;

  // Render the layer in the component tree, not portalled; overlays here do the same.
  const layer = (
    <div data-portal-of="pdf-preview" className={`${LAYER} ds-suspends`} hidden={!isOpen}>
      <div
        {...rest}
        ref={(node) => {
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={loading || undefined}
        data-ui="pdf-preview"
        data-part="root"
        data-state={state}
        className={[ROOT, className].filter(Boolean).join(' ')}
      >
        <div
          data-part="scrim"
          className={`${SCRIM} motion-safe:transition-opacity motion-safe:duration-base motion-safe:ease-[var(--easing-standard)] ${entered ? 'opacity-[var(--opacity-scrim)]' : 'opacity-0'}`}
          onClick={close}
        />
        {/* The panel is detached by an outside click; beyond it is the scrim. */}
        <div
          ref={panelRef}
          data-part="panel"
          className={`${PANEL} motion-safe:transition-[translate] motion-safe:duration-aggressive motion-safe:ease-standard ${
            entered ? 'motion-safe:translate-y-0' : 'motion-safe:translate-y-3'
          }`}
        >
          <div data-part="header" className={HEADER}>
            {/* text: single -- ellipsis line; full title in name and tooltip. */}
            <span id={titleId} className="min-w-0 flex-1 truncate text-body font-semibold text-text-heading" title={title}>
              {title || t('open')}
            </span>
            <Button
              data-part="close"
              data-part-label=""
              variant="ghost"
              aria-label={t('close')}
              title={t('close')}
              className="cursor-pointer"
              onActivate={close}
            >
              <Icon name="close" data-icon data-part="icon" />
            </Button>
          </div>

          <div data-part="body" className="group relative min-h-0 flex-1 overflow-hidden">
            {/* Focusable scroll container so keyboard users can scroll. */}
            <div ref={scrollerRef} tabIndex={0} className="absolute inset-0 overflow-auto overscroll-contain p-4">
              {isOpen && status !== 'error' ? (
                <Document
                  key={`${src}:${attempt}`}
                  file={src}
                  suspense={false}
                  loading={null}
                  error={null}
                  noData={null}
                  onLoadSuccess={({ numPages: total }) => setNumPages(total)}
                  onLoadError={() => setStatus('error')}
                  onSourceError={() => setStatus('error')}
                >
                  <div className="flex flex-col items-center gap-4">
                    {rendered.map((number, index) => (
                      <div key={number} className="ds-card-enter" style={{ '--i': Math.min(index, 8) } as React.CSSProperties}>
                        <Page
                          pageNumber={number}
                          width={pageWidth}
                          loading={null}
                          error={null}
                          renderTextLayer={false}
                          renderAnnotationLayer={false}
                          onRenderSuccess={() => setStatus((current) => (current === 'error' ? current : 'ready'))}
                          onRenderError={() => setStatus('error')}
                          className="shadow-md"
                        />
                      </div>
                    ))}
                  </div>
                </Document>
              ) : null}
            </div>
            {/* `one`: in every frame, hidden when it has nothing to say. */}
            <span
              data-part="indicator"
              hidden={!loading}
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 overflow-hidden text-body text-text-body"
            >
              {/* Indeterminate wait: the sweep pauses while scrolling (A2). */}
              <span aria-hidden="true" className="absolute inset-0 overflow-hidden">
                <span className="block h-full w-1/3 ds-track-sheen bg-surface-mask opacity-[var(--opacity-disabled)] group-hover:[animation-play-state:paused]" />
              </span>
              <Icon name="loader" size="md" aria-hidden className="ds-spin" />
              <span className="whitespace-nowrap rounded-md bg-surface-raised px-3 py-1 shadow-sm">{t('loading')}</span>
            </span>
            <div
              data-part="error"
              role="alert"
              hidden={status !== 'error'}
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-body text-text-body"
            >
              <p className="max-w-[36ch] text-error">{t('loadError')}</p>
              <Button
                data-part="retry"
                data-part-label=""
                variant="outline"
                className="px-4 cursor-pointer"
                onActivate={() => {
                  onRetry?.();
                  setAttempt((n) => n + 1);
                }}
              >
                <Icon name="rotate-ccw" data-icon data-part="icon" />
                <span className="whitespace-nowrap">{t('retry')}</span>
              </Button>
            </div>
          </div>

          <div data-part="footer" className={FOOTER}>
            <div className="flex items-center gap-2">
              {/* Zoom controls render on every viewport. */}
              <Button
                data-part="toolbar-control"
                data-part-label=""
                variant="outline"
                aria-label={t('zoomOut')}
                title={t('zoomOut')}
                disabled={zoom <= 0.5}
                onActivate={() => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(2))))}
              >
                <Icon name="zoom-out" data-icon data-part="icon" />
              </Button>
              <span data-part="zoom-level" aria-live="polite" className="whitespace-nowrap text-caption text-text-muted">
                {t('zoomLevel', { percent: Math.round(zoom * 100) })}
              </span>
              <Button
                data-part="toolbar-control"
                data-part-label=""
                variant="outline"
                aria-label={t('zoomIn')}
                title={t('zoomIn')}
                disabled={zoom >= 3}
                onActivate={() => setZoom((z) => Math.min(3, Number((z + 0.2).toFixed(2))))}
              >
                <Icon name="zoom-in" data-icon data-part="icon" />
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                data-part="toolbar-control"
                data-part-label=""
                variant="outline"
                aria-label={t('prevPage')}
                title={t('prevPage')}
                disabled={page <= 1}
                onActivate={() => setPage((p) => Math.max(1, p - 1))}
              >
                {/* Chevrons mirror under rtl via the directional Icon. */}
                <Icon name="chevron-left" data-icon data-part="icon" />
              </Button>
              <span data-part="page-indicator" aria-live="polite" className="whitespace-nowrap text-caption text-text-muted">
                {t('pageIndicator', { page, pages: numPages || 1 })}
              </span>
              <Button
                data-part="toolbar-control"
                data-part-label=""
                variant="outline"
                aria-label={t('nextPage')}
                title={t('nextPage')}
                disabled={numPages > 0 && page >= numPages}
                onActivate={() => setPage((p) => (numPages ? Math.min(numPages, p + 1) : p + 1))}
              >
                <Icon name="chevron-right" data-icon data-part="icon" />
              </Button>
            </div>

            <Button
              data-part="toolbar-control"
              data-part-label=""
              variant="outline"
              className="px-4"
              aria-label={t('download')}
              title={t('download')}
              onActivate={download}
            >
              <Icon name="download" data-icon data-part="icon" />
              <span className="max-sm:hidden whitespace-nowrap">{t('download')}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {trigger}
      {layer}
    </>
  );
});
