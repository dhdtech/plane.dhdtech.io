/** AnnotationLayer component for viewing and creating annotations on a document. */
import { Check, MessageSquarePlus, MoveHorizontal, X } from 'lucide-react';
import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import { Button } from '../button/Button';
import {
  core as alCore, isStale, markerAttrs, visible,
  type ALProps, type ALAction, type ALState, type Annotation, type AnnotationAnchor,
} from '../core/annotation-layer/core';
import { useCore } from '../core/_kit/use-store';
import { translatorFor } from '../messages';

/** A reply entry as the composed §47 thread carries it; the anchor scopes that thread, never a copy of it. */
interface Reply { id: string; author: string; body: string; createdAt: string }

/** Where a mark is drawn: the rectangle of its quote in the page as rendered. */
type Placed = { x: number; y: number; width: number; height: number };

/** Returns whether two placed-rectangle maps are equal within half a pixel.
 *  @param a - the previous placement map.
 *  @param b - the next placement map.
 *  @returns True when the maps match.
 */
const samePlaced = (a: Record<string, Placed>, b: Record<string, Placed>): boolean => {
  const keys = Object.keys(b);
  return keys.length === Object.keys(a).length && keys.every((k) => {
    const was = a[k], now = b[k]!;
    return was !== undefined && Math.abs(was.x - now.x) < 0.5 && Math.abs(was.y - now.y) < 0.5 && Math.abs(was.width - now.width) < 0.5;
  });
};

// Omit DOM onSelect: the contract's own onSelect carries the annotation id.
export interface AnnotationLayerProps extends Omit<HTMLAttributes<HTMLElement>, 'id' | 'onSelect'> {
  src: string;
  annotations: ReadonlyArray<Annotation>;
  selectedId?: string | null;
  readOnly?: boolean;
  showResolved?: boolean;
  id: string;
  pages?: ReadonlyArray<string> | null;
  onSelect?: (id: string) => void;
  onCreate?: (anchor: AnnotationAnchor) => void;
  onReply?: (payload: { id: string; body: string }) => void;
  onResolve?: (id: string) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
/** Every control is the library's own `outline` button and clears the 44px floor at every width; the
 *  caller keeps only the width floor, the drawn border the variant does not use, and the on/off surface
 *  an `aria-pressed` toggle carries where a momentary press would not. */
const TOUCH = 'min-w-[var(--component-annotation-anchor-size)] min-h-[var(--component-annotation-anchor-size)]! shrink-0 cursor-pointer border-border-default motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-[transform,scale] motion-safe:duration-fast motion-safe:ease-standard';
const ON = 'bg-surface-selected text-text-heading';

/** The declared target floor and the declared anchor size are the same token: the marker's BOX is the
 *  size a finger hits, never the thing painted over the document. */
const ANCHOR = 'var(--component-annotation-anchor-size)';
/** The page's rail -- `--size-12`, 48px -- is the column a mark is drawn in, reserved by the page's own
 *  inline-start padding. The document's text column starts after it, which is what makes "a mark strikes
 *  no glyph" a property of the LAYOUT rather than of a fixture that happens to leave room.
 *  The pin: the mark itself. Sized from a token, never from the anchor it names. */
const PIN_SIZE = 'var(--size-6)';
/** The state a marker changes through is a transition, and the transition is what reduced motion removes. */
const MARKER_MOTION =
  'motion-safe:transition-[background-color,border-color,box-shadow] motion-safe:duration-fast motion-safe:ease-standard';
/** The sheet slides in on the same terms: under reduced motion `starting:` is inert and the panel renders
 *  at its final geometry. */
const SHEET_MOTION =
  'motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-base motion-safe:ease-standard';

/** The sheet's declared entry point: the composer a create just opened, otherwise its first control.
 *  @param draft - whether a live draft is open.
 *  @returns The CSS selector for the entry control.
 */
const selectorOf = (draft: boolean): string =>
  draft ? '[data-part="draft-control"]' : 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** The document's own name, as the region's accessible name -- the composed §9 preview's title.
 *  @param src - the document source URL.
 *  @returns The file name, or the source when no name exists.
 */
const titleOf = (src: string): string => {
  const name = src.split(/[?#]/)[0]!.split('/').pop()!;
  return name === '' ? src : name;
};

export const AnnotationLayer = forwardRef<HTMLElement, AnnotationLayerProps>(function AnnotationLayer(
  {
    src, annotations, selectedId = null, readOnly = false, showResolved = true, id, pages = null,
    onSelect, onCreate, onReply, onResolve, className, ...rest
  },
  ref,
) {
  const t = translatorFor('annotation-layer');
  const host = useRef<HTMLElement | null>(null);
  const attach = useCallback((node: HTMLElement | null) => {
    host.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as MutableRefObject<HTMLElement | null>).current = node;
  }, [ref]);
  const props: ALProps = { id, src, annotations, selectedId, readOnly, showResolved, pages };
  const env = { baseId: id, t };
  const store = useCore<ALProps, ALState, ALAction>(alCore, props, env, (e) => {
    if (e.name === 'onSelect') onSelect?.(String(e.payload));
    else if (e.name === 'onCreate') onCreate?.(e.payload as AnnotationAnchor);
    else if (e.name === 'onReply') onReply?.(e.payload as { id: string; body: string });
    else onResolve?.(String(e.payload));
  });

  const state = store.get();
  const attrs = store.attrs();
  const shown = visible(state, props);
  const pageList: ReadonlyArray<string> = pages ?? [];
  const pageCount = pageList.length;
  /** The ordinal every mark carries and the thread repeats: the index in the list the READER sees, in
   *  document order, so a pin's number and the row it opens are the same number. */
  const ordinals = new Map(shown.map((a, i) => [a.id, i + 1]));

  /** Where each mark is DRAWN: the rectangle its quote actually occupies in the page as laid out. The
   *  stored rectangle is the anchor's last known position and the fallback -- a document reflows at every
   *  width, and a mark pinned to a stored rectangle marks whatever sentence has moved under it (measured
   *  at 420: the mark whose quote is `sixty days written notice`, in Clause 3, sat on Clause 2). A quote
   *  that is no longer on its page measures nothing and keeps the stored rectangle, which is the stale
   *  state, never a dropped mark. */
  const [placed, setPlaced] = useState<Record<string, Placed>>({});
  useLayoutEffect(() => {
    const host = pane.current;
    if (host === null || pages === null) {
      setPlaced((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      return;
    }
    const measure = () => {
      const next: Record<string, Placed> = {};
      for (const a of annotations) {
        const quote = a.anchor.quote;
        if (quote === null || quote === '') continue;
        const pageEl = host.querySelector<HTMLElement>(`[data-page="${a.anchor.page}"]`);
        const text = pageEl?.querySelector('span')?.firstChild ?? null;
        if (!(text instanceof Text)) continue;
        const at = text.data.indexOf(quote);
        if (at < 0) continue;
        const range = host.ownerDocument.createRange();
        range.setStart(text, at);
        range.setEnd(text, at + quote.length);
        const first = Array.from(range.getClientRects()).find((r) => r.width > 0 && r.height > 0);
        if (first === undefined || pageEl === null) continue;
        const box = pageEl.getBoundingClientRect();
        next[a.id] = { x: first.left - box.left, y: first.top - box.top, width: first.width, height: first.height };
      }
      setPlaced((prev) => (samePlaced(prev, next) ? prev : next));
    };
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(host);
    return () => seen.disconnect();
  }, [annotations, pages]);
  const selected = annotations.find((a) => a.id === state.selected) ?? null;
  /** The ordinal the inspector's own title repeats -- the same number the pin and the thread row carry. */
  const selectedOrdinal = selected === null ? undefined : ordinals.get(selected.id);
  const [annotating, setAnnotating] = useState(false);
  const [box, setBox] = useState<AnnotationAnchor | null>(null);
  /** The reply the composer holds; cleared on submit, so the emitted body is the only thing that survives. */
  const [replyBody, setReplyBody] = useState('');
  /** The rectangle in the pane: the one being dragged, or the live draft once the pointer is released. */
  const mark: AnnotationAnchor | null = box ?? state.draft;
  const pane = useRef<HTMLDivElement | null>(null);
  const toolbar = useRef<HTMLDivElement | null>(null);
  const sheet = useRef<HTMLElement | null>(null);
  const entered = useRef(false);
  const openedBy = useRef<{ marker: string | null; draft: boolean }>({ marker: null, draft: false });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const inspectorId = `${id}-inspector`;
  /** The sheet is open on an anchor OR on a live draft: a drawn rectangle with no reachable commit is a
   *  draft the reader cannot finish. */
  const sheetOpen = selected !== null || state.draft !== null;
  // Focus enters the sheet and returns to the marker that opened it on close.
  useEffect(() => {
    if (sheetOpen) {
      openedBy.current = { marker: state.selected, draft: state.draft !== null };
      if (entered.current) return;
      entered.current = true;
      const node = sheet.current!;
      const first = node.querySelector<HTMLElement>(selectorOf(state.draft !== null));
      requestAnimationFrame(() => first?.focus());
      return;
    }
    entered.current = false;
    const { marker, draft } = openedBy.current;
    openedBy.current = { marker: null, draft: false };
    // A discarded draft returns focus to the control that opened the mode.
    const home =
      marker !== null
        ? host.current?.querySelector<HTMLElement>(`[data-marker-id="${marker}"]`)
        : draft
          ? toolbar.current?.querySelector<HTMLElement>('[data-part="draft-control"]')
          : null;
    if (home) requestAnimationFrame(() => home.focus());
  }, [sheetOpen, state.selected, state.draft]);

  /** Closing the inspector returns focus to the marker that opened it -- a control never vanishes under
   *  the caret. The return itself is the effect above, so the close control and the Escape key land the
   *  caret in the same place. */
  const closeInspector = () => store.dispatch({ type: 'close' });
  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    // The core owns key dispatch; the DOM spacebar ' ' maps to the Space key name.
    if (!store.key(e.key === ' ' ? 'Space' : e.key)) return;
    e.preventDefault();
  };

  const pageAt = (target: EventTarget | null): { index: number; rect: DOMRect } | null => {
    const el = (target as HTMLElement | null)?.closest('[data-page]') as HTMLElement | null;
    if (!el) return null;
    return { index: Number(el.dataset.page!), rect: el.getBoundingClientRect() };
  };
  /** The rectangle the READER's own text selection occupies on a page -- the keyboard path to a draft.
   *  The pointer path draws the rectangle; this one takes the selection the reader already made, so a
   *  keyboard-only reader can turn a selection into an annotation without dragging. */
  const selectionAnchor = (): AnnotationAnchor | null => {
    const host = pane.current!;
    const sel = host.ownerDocument.getSelection();
    if (sel === null || sel.rangeCount === 0 || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    const node = range.commonAncestorContainer;
    const el = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
    const pageEl = el?.closest('[data-page]') as HTMLElement | null;
    if (pageEl === null || !host.contains(pageEl)) return null;
    const quote = sel.toString().trim();
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    const first = rects[0];
    if (quote === '' || first === undefined) return null;
    const box = pageEl.getBoundingClientRect();
    const top = Math.min(...rects.map((r) => r.top));
    return {
      page: Number(pageEl.dataset.page!),
      rect: {
        x: first.left - box.left, y: top - box.top,
        width: Math.max(...rects.map((r) => r.right)) - first.left,
        height: Math.max(...rects.map((r) => r.bottom)) - top,
      },
      quote, prefix: null, suffix: null,
    };
  };
  /** No selection: the keyboard draft starts on the document's first line, MEASURED from the page's own
   *  text -- never a literal rectangle, so the seed survives whatever the page is restyled into. */
  const seedAnchor = (): AnnotationAnchor | null => {
    const host = pane.current;
    const pageEl = host?.querySelector<HTMLElement>('[data-page]') ?? null;
    if (host === null || pageEl === null) return null;
    const text = pageEl.querySelector('span')?.firstChild ?? null;
    if (!(text instanceof Text) || text.data.length === 0) return null;
    const line = text.data.split('\n')[0]!;
    const range = host.ownerDocument.createRange();
    range.setStart(text, 0);
    range.setEnd(text, Math.max(1, line.length));
    const rect = Array.from(range.getClientRects()).find((r) => r.width > 0 && r.height > 0);
    if (rect === undefined) return null;
    const box = pageEl.getBoundingClientRect();
    return {
      page: Number(pageEl.dataset.page!),
      rect: { x: rect.left - box.left, y: rect.top - box.top, width: rect.width, height: rect.height },
      quote: null, prefix: null, suffix: null,
    };
  };
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!annotating || readOnly) return;
    drag.current = { x: e.clientX, y: e.clientY };
    setBox(null);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (from === null) return;
    const at = pageAt(e.target) ?? pageAt(pane.current?.querySelector('[data-page]') ?? null);
    if (at === null) return;
    setBox({
      page: at.index,
      rect: {
        x: Math.min(from.x, e.clientX) - at.rect.left,
        y: Math.min(from.y, e.clientY) - at.rect.top,
        width: Math.abs(e.clientX - from.x),
        height: Math.abs(e.clientY - from.y),
      },
      quote: null, prefix: null, suffix: null,
    });
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    drag.current = null;
    if (from === null || !annotating || readOnly) return;
    setBox(null);
    const at = pageAt(e.target) ?? pageAt(pane.current?.querySelector('[data-page]') ?? null);
    const w = Math.abs(e.clientX - from.x), h = Math.abs(e.clientY - from.y);
    // A tap is not a draft: an abandoned rectangle is discarded, never posted.
    if (at === null || w < 8 || h < 8) return;
    setAnnotating(false);
    store.dispatch({
      type: 'startDraft',
      anchor: {
        page: at.index,
        rect: {
          x: Math.min(from.x, e.clientX) - at.rect.left,
          y: Math.min(from.y, e.clientY) - at.rect.top,
          width: w, height: h,
        },
        quote: null, prefix: null, suffix: null,
      },
    });
  };
  /** The keyboard path to a draft, the one the pointer alone left out. With Annotate on the pane is
   *  focusable (the contract's Tab order puts it before the markers); Enter or Space there starts the
   *  draft the pointer would have drawn -- from the reader's own selection, or the document's first line
   *  when there is none -- dispatching the same `startDraft` the pointer path uses. The commit/discard
   *  controls and Escape then finish it on the same terms, so no second gesture model is introduced. */
  const onPaneKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!annotating || readOnly || e.target !== e.currentTarget) return;
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const anchor = selectionAnchor() ?? seedAnchor();
    if (anchor === null) return;
    e.preventDefault();
    e.stopPropagation();
    setAnnotating(false);
    store.dispatch({ type: 'startDraft', anchor });
  };

  /** The mark a reader sees: a PIN IN THE PAGE'S RAIL, at the annotated line, carrying its own ordinal.
   *
   *  Painting the anchor's rectangle -- what this did before -- drew the mark's border on the glyphs the
   *  anchor NAMES, because a text anchor's rectangle is by construction over text: measured, 21 characters
   *  struck at 1440 and 34 at 320 (`ause`, `Clause 2`, `Clause 5`), every one of them the text under the
   *  mark. The anchor's LINE still decides where the pin sits; the rail decides where in the line. */
  const renderMarker = (a: Annotation) => {
    const stale = isStale(a, pages);
    const unread = a.unread && !state.read.includes(a.id);
    const resolved = a.state === 'resolved';
    const isSelected = state.selected === a.id;
    const ordinal = ordinals.get(a.id)!;
    // The 44px target keeps the anchor's x and paints nothing to keep marks apart.
    const rect = placed[a.id] ?? a.anchor.rect;
    const centreX = rect.x + rect.width / 2;
    const centreY = rect.y + rect.height / 2;
    const boxStart = `max(0px, ${centreX}px - ${ANCHOR} / 2)`;
    const boxTop = `clamp(0px, ${centreY}px - ${ANCHOR} / 2, 100% - ${ANCHOR})`;
    // The pin sits on the page rail via --space-2 and rides the target's clamp.
    const pinStart = `calc(var(--space-2) - ${boxStart})`;
    const pinTop = `calc((${ANCHOR} - ${PIN_SIZE}) / 2)`;
    const badge = resolved ? 'border-state-resolved' : 'border-border-default';
    const badgeGlyph = resolved ? 'text-state-resolved' : 'text-text-muted';
    return (
      <Button
        bare
        key={a.id}
        type="button"
        data-part="marker"
        data-marker-id={a.id}
        {...markerAttrs(state, props, a.id)}
        // aria-controls must name this instance's inspector id.
        aria-controls={isSelected ? inspectorId : undefined}
        // The ordinal is the marker text and accessible name, never colour alone.
        aria-label={`${ordinal}. ${a.author} — ${a.body}`}
        onClick={() => store.dispatch({ type: 'select', id: a.id })}
        onFocus={() => store.dispatch({ type: 'focus', id: a.id })}
        // The focus ring belongs to the pin (group-focus-visible), not the target.
        className="group absolute z-[var(--layer-sticky)] focus-visible:ring-0! focus-visible:ring-offset-0!"
        style={{ insetInlineStart: boxStart, top: boxTop, width: ANCHOR, height: ANCHOR }}
      >
        <span
          aria-hidden="true"
          className={`absolute flex size-[var(--size-6)] items-center justify-center rounded-full border-[length:var(--border-width-thin)] text-caption font-medium tabular-nums text-text-body ${MARKER_MOTION} ${
            resolved ? 'border-state-resolved bg-[color:color-mix(in_srgb,var(--color-state-resolved)_calc(var(--opacity-tint-strong)*100%),transparent)] group-hover:bg-[color:color-mix(in_srgb,var(--color-state-resolved)_calc(var(--opacity-tint-emphasis)*100%),transparent)]' : 'border-diff-changed bg-[color:color-mix(in_srgb,var(--color-diff-changed)_calc(var(--opacity-tint-strong)*100%),transparent)] group-hover:bg-[color:color-mix(in_srgb,var(--color-diff-changed)_calc(var(--opacity-tint-emphasis)*100%),transparent)]'
          } ${isSelected ? 'ds-check-pop' : unread ? 'ds-marker-pulse' : ''} ${isSelected ? 'ring-[length:var(--focus-ring-width)] ring-focus-ring' : ''} group-focus-visible:ring-[length:var(--focus-ring-width)] group-focus-visible:ring-focus-ring group-focus-visible:ring-offset-[length:var(--focus-ring-offset)] group-focus-visible:ring-offset-surface-raised`}
          style={{ insetInlineStart: pinStart, top: pinTop }}
        >
          {ordinal}
          {/* resolved and stale are glyphs on the pin's inline-end, not tone alone. */}
          {(resolved || stale) && (
            <span
              className={`absolute -end-2 -top-2 flex size-[var(--icon-size-sm)] items-center justify-center rounded-full border-[length:var(--border-width-hairline)] bg-surface-raised ${badge}`}
            >
              {resolved ? (
                <Check aria-hidden="true" className={`size-[var(--size-2)] ${badgeGlyph}`} />
              ) : (
                <MoveHorizontal aria-hidden="true" className={`size-[var(--size-2)] ${badgeGlyph}`} />
              )}
            </span>
          )}
          {/* The unread mark is a named dot on its own corner, not just a span. */}
          {unread && <span data-unread="true" className="absolute -end-1 -bottom-1 size-2 rounded-full bg-state-running ds-flag-pop origin-bottom-right" />}
        </span>
      </Button>
    );
  };

  const repliesOf = (a: Annotation): Reply[] => (a.replies as unknown as Reply[]) ?? [];

  return (
    <section
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={titleOf(src)}
      data-ui="annotation-layer"
      data-part="root"
      {...attrs.root}
      onKeyDown={onKeyDown}
      className={`relative flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default text-text-body shadow-sm ${className ?? ''}`}
    >
      <div ref={toolbar} data-part="toolbar" {...attrs.toolbar} className="flex flex-wrap items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1">
        <span className="whitespace-nowrap text-caption font-medium text-text-heading">{titleOf(src)}</span>
        <span data-part="badge" {...attrs.badge} className="whitespace-nowrap rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] px-2 py-0.5 text-caption text-text-body">
          {t('count', { count: annotations.length })}
        </span>
        <span className="min-w-0 flex-1" />
        {/* read-only removes the create control from the DOM, never merely dims it. */}
        {!readOnly && (
          <Button
            variant="outline"
            data-part="draft-control"
            aria-label={t('create')}
            aria-pressed={annotating}
            onActivate={() => {
              setAnnotating((on) => !on);
              setBox(null);
            }}
            className={[TOUCH, 'text-caption', annotating ? ON : ''].filter(Boolean).join(' ')}
          >
            <span data-part="icon" className="inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center">
              <MessageSquarePlus aria-hidden="true" className="size-full" />
            </span>
            <span className="whitespace-nowrap">{t('create')}</span>
          </Button>
        )}
        <Button
          variant="outline"
          data-part="toggle-resolved"
          aria-label={t('showResolved')}
          aria-pressed={state.showResolved}
          onActivate={() => store.dispatch({ type: 'toggleResolved' })}
          className={[TOUCH, 'text-caption', state.showResolved ? ON : ''].filter(Boolean).join(' ')}
        >
          <span className="whitespace-nowrap">{t('showResolved')}</span>
        </Button>
        <Button
          variant="outline"
          data-part="close"
          {...attrs.close}
          hidden={selected === null}
          onActivate={closeInspector}
          className={[TOUCH, 'text-caption', 'cursor-pointer'].join(' ')}
        >
          <span data-part="icon" className="inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center">
            <X aria-hidden="true" className="size-full" />
          </span>
          <span className="whitespace-nowrap">{t('close')}</span>
        </Button>
      </div>

      <div
        ref={pane}
        data-part="pane"
        {...attrs.pane}
        // aria-readonly is unsupported on region; state is exposed via data-state.
        aria-readonly={undefined}
        // While annotating the pane is focusable so keyboard can start a draft.
        aria-label={annotating ? t('create') : undefined}
        tabIndex={annotating ? 0 : -1}
        data-annotating={annotating ? 'true' : 'false'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onKeyDown={onPaneKeyDown}
        className={`relative flex min-w-0 flex-col gap-4 bg-surface-canvas p-2 ${annotating ? 'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring' : ''}`}
      >
        {pages === null ? (
          <div
            aria-hidden="true"
            className="flex min-h-[var(--component-chart-height)] flex-col gap-2"
          >
            {[0, 1].map((i) => (
              <span key={i} className="block flex-1 rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] ds-pulse" />
            ))}
          </div>
        ) : (
          pageList.map((text, i) => (
            <div
              key={i}
              data-page={i + 1}
              // Inline-start inset is the rail; marks draw there, never on the text.
              style={{ '--i': Math.min(i, 8) } as CSSProperties}
              className="relative mx-auto w-full max-w-[var(--component-dialog-width-lg)] rounded-sm bg-surface-raised py-4 pe-4 ps-[var(--size-12)] font-mono text-caption leading-relaxed text-text-body shadow-sm ds-field-enter [animation-duration:var(--duration-aggressive)] [animation-delay:calc(var(--i)*var(--stagger-step))] [animation-timing-function:var(--easing-standard)]"
            >
              <span className="whitespace-pre-wrap break-words">{text}</span>
              {/* A marker past the last page keeps its rectangle on the first page. */}
              {shown.filter((a) => a.anchor.page === i + 1 || (i === 0 && a.anchor.page > pageCount)).map(renderMarker)}
              {/* The rectangle shows while dragging and for a live draft. */}
              {mark !== null && mark.page === i + 1 && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute z-[var(--layer-drawer)] rounded-sm border-[length:var(--border-width-thin)] border-dashed border-state-draft bg-[color:color-mix(in_srgb,var(--color-state-draft)_calc(var(--opacity-tint)*100%),transparent)] ds-flag-pop ${SHEET_MOTION}`}
                  style={{ left: `${mark.rect.x}px`, top: `${mark.rect.y}px`, width: `${mark.rect.width}px`, height: `${mark.rect.height}px` }}
                />
              )}
            </div>
          ))
        )}
      </div>

      <aside
        ref={sheet}
        data-part="inspector"
        {...attrs.inspector}
        id={inspectorId}
        // Name the dialog only while an annotation is selected; drafts name nothing.
        aria-labelledby={selected !== null ? `${inspectorId}-label` : undefined}
        // Open on an anchor or live draft so commit/discard controls stay reachable.
        hidden={!sheetOpen}
        data-text="wrap"
        // Pinned on both edges from sm up; the box is the frame and content scrolls.
        className={`flex w-full min-w-0 flex-col gap-3 border-t-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 sm:absolute sm:end-2 sm:top-16 sm:bottom-2 sm:z-[var(--layer-popover)] sm:w-[var(--component-annotation-sheet-width)] sm:overflow-y-auto sm:rounded-md sm:border-[length:var(--border-width-hairline)] ${SHEET_MOTION} ${sheetOpen ? 'ds-card-enter' : ''}`}
      >
        {selected !== null && (
          // The title names the dialog and the reply field by the pin's ordinal.
          <h2 id={`${inspectorId}-label`} data-text="wrap" className="break-words text-caption font-medium text-text-heading">
            {selectedOrdinal === undefined ? selected.author : `${selectedOrdinal}. ${selected.author}`}
          </h2>
        )}
        <div className="flex flex-col gap-1">
          {shown.map((a, ai) => (
            <Button
              bare
              key={a.id}
              type="button"
              data-part="annotation"
              title={`${a.author} — ${a.body}`}
              onClick={() => store.dispatch({ type: 'select', id: a.id })}
              style={{ '--i': Math.min(ai, 8) } as CSSProperties}
              className={`flex min-h-[var(--component-annotation-anchor-size)] w-full min-w-0 cursor-pointer items-center gap-2 rounded-sm px-2 text-start text-caption ds-list-enter [animation-delay:calc(var(--i)*var(--stagger-step))] motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-[transform,scale,box-shadow,translate] ${state.selected === a.id ? 'bg-surface-selected text-text-heading' : 'text-text-body hover:bg-surface-hover'} ${FOCUS}`}
            >
              {/* The thread repeats the pin's ordinal in the same order. */}
              <span data-part="badge" className="shrink-0 whitespace-nowrap rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default px-[var(--space-1)] font-medium text-text-muted">
                {ordinals.get(a.id)}
              </span>
              <span data-part="author" aria-label={a.author} className="max-w-[40%] shrink-0 truncate">{a.author}</span>
              <span data-part="timestamp" className="shrink-0 whitespace-nowrap text-text-muted">{a.createdAt}</span>
              <span className="min-w-0 flex-1 truncate">{a.anchor.quote ?? a.body}</span>
            </Button>
          ))}
        </div>

        {/* Nothing posts until the draft is committed; discard removes it. */}
        {state.draft !== null && (
          <div className="flex flex-wrap items-center gap-2 rounded-sm bg-[color:color-mix(in_srgb,var(--color-state-draft)_calc(var(--opacity-tint)*100%),transparent)] p-2" data-text="wrap">
            <span className="min-w-0 flex-1 text-caption text-text-body">{t('create')}</span>
            <Button
              variant="outline"
              data-part="draft-control"
              {...attrs['draft-control']}
              aria-label={t('commit')}
              onActivate={() => store.dispatch({ type: 'commitDraft' })}
              className={[TOUCH, 'text-caption'].join(' ')}
            >
              <span className="whitespace-nowrap">{t('commit')}</span>
            </Button>
            <Button
              variant="outline"
              data-part="draft-control"
              aria-label={t('discard')}
              onActivate={() => store.dispatch({ type: 'discard' })}
              className={[TOUCH, 'text-caption'].join(' ')}
            >
              <span className="whitespace-nowrap">{t('discard')}</span>
            </Button>
          </div>
        )}

        {selected !== null && (
          <div className="flex min-w-0 flex-col gap-2">
            <p data-text="wrap" className="break-words text-body text-text-body">{selected.anchor.quote ?? selected.body}</p>
            {/* No reply is allowed on a resolved or read-only annotation. */}
            {(readOnly || selected.state === 'resolved') && (
              <p data-text="wrap" className="text-caption text-text-muted">{t('readOnly')}</p>
            )}
            {repliesOf(selected).map((r) => (
              <article key={r.id} data-part="comment" data-text="wrap" className="flex min-w-0 flex-col gap-1 rounded-sm bg-surface-default p-2">
                <div className="flex items-center gap-2">
                  <span data-part="author" aria-label={r.author} className="max-w-[50%] shrink-0 truncate text-caption text-text-heading">{r.author}</span>
                  <span data-part="timestamp" className="shrink-0 whitespace-nowrap text-caption text-text-muted">{r.createdAt}</span>
                </div>
                <p data-text="wrap" className="break-words text-body text-text-body">{r.body}</p>
              </article>
            ))}
            {!readOnly && selected.state === 'open' && (
              <Button
                variant="outline"
                // Not part close: that part is the toolbar's close button.
                aria-label={t('commit')}
                onActivate={() => store.dispatch({ type: 'resolve', id: selected.id })}
                className={[TOUCH, 'self-start text-caption'].join(' ')}
              >
                <span data-part="icon" className="inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center">
                  <Check aria-hidden="true" className="size-full" />
                </span>
                <span className="whitespace-nowrap">{t('commit')}</span>
              </Button>
            )}
            {/* Reply composer: omitted for resolved or read-only annotations. */}
            {!readOnly && selected.state === 'open' && (
              <form
                className="flex min-w-0 flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const body = replyBody.trim();
                  if (body === '') return;
                  store.dispatch({ type: 'reply', body });
                  setReplyBody('');
                }}
              >
                <textarea
                  // The field is named by the thread title the sheet carries.
                  aria-labelledby={`${inspectorId}-label`}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  rows={2}
                  className="w-full min-w-0 resize-y rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2 text-body text-text-body focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring"
                />
                <Button
                  variant="outline"
                  type="submit"
                  disabled={replyBody.trim() === ''}
                  aria-label={t('commit')}
                  className={[TOUCH, 'self-start text-caption'].join(' ')}
                >
                  <span className="whitespace-nowrap">{t('commit')}</span>
                </Button>
              </form>
            )}
          </div>
        )}
      </aside>
    </section>
  );
});
