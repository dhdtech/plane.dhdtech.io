/** Chat thread showing turns, tool steps, composer and read state. */
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { Icon } from '../icon/Icon';
import { IconButton } from '../icon-button/IconButton';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputTextarea } from '../input-textarea/InputTextarea';
import { Skeleton } from '../skeleton/Skeleton';
import { formatInstant, viewLocale } from '../core/_shared/date/relative';
import { readKey, writeKey } from '../core/_kit/use-store';
import { translatorFor } from '../messages';
import type { Actor, AgentStep, ThreadState } from '../types';

/**
 * §54's step is §65's `AgentStep` plus the one field §54 adds: the text a failed tool call reports.
 * Declaring a second step shape beside `AgentStep` is what let the two drift — the trace spells a
 * finished step's word "Done", the chat spelled it "Succeeded", and `queued` had no word at all
 * here while the trace carried one.
 */
export type ChatStep = AgentStep & { error?: string | null };

/**
 * One exchange. `role` is the one field the row cannot infer: it is what puts the reader's own turn
 * on its own side of the thread and what keeps "ask a follow-up" off it.
 */
export interface ChatMessage {
  id: string;
  author: Actor;
  timestamp: string;
  body: string;
  /**
   * Which participant spoke. REQUIRED, because it is the only thing that can put the reader's own
   * turn on its own side of the thread: a conversation whose two participants are laid out
   * identically is a log, not a conversation. It also decides the one action that may not appear on
   * the reader's own message -- "ask a follow-up" (see `followsUp`).
   */
  role: 'user' | 'assistant';
  unread?: boolean;
  quote?: string | null;
  state?: 'running' | 'succeeded' | 'failed' | null;
  error?: string | null;
  steps?: ReadonlyArray<ChatStep>;
}

export interface ChatThreadProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
  id: string;
  messages: ReadonlyArray<ChatMessage>;
  streaming?: boolean;
  streamSteps?: ReadonlyArray<ChatStep>;
  threadState?: ThreadState | null;
  readOnly?: boolean;
  onSend?: (text: string) => void;
  onQuestion?: (payload: { messageId: string; text: string }) => void;
  onRetry?: (messageId: string) => void;
  onStop?: (messageId: string) => void;
}

/**
 * The frame. It is §42's and §51's own bar -- the same radius, border, OPAQUE surface and shadow --
 * so a record page reads as one system. `bg-surface-raised` is opaque and that is deliberate: a
 * translucent root puts the contract's own `color.text.body on color.surface.card` pair at the
 * mercy of whatever scrolls under it, and `backdrop-filter` additionally makes the element the
 * containing block for every `position: fixed` descendant. Both were measured on §42, §51 and §42's
 * diff and removed there for the same two reasons.
 *
 * It carries no padding of its own: the bands are full-bleed, each with its own inset, and the
 * header's and the composer's rules span the whole frame width -- which is the band rhythm §42 and
 * §51 establish.
 */
const ROOT =
  'relative flex w-full min-w-0 flex-col rounded-lg border-[length:var(--border-width-hairline)] border-border-strong bg-surface-raised text-text-body shadow-sm';

/** A band's edge: the same 44px floor, the same inset, the same rule the whole family draws. */
const BAND = 'flex min-w-0 items-center gap-2 border-border-default px-3';
const HEADER = `${BAND} min-h-[var(--component-field-height)] border-b-[length:var(--border-width-hairline)]`;

/**
 * The transcript. It IS the scroll container §54 declares (`body: gesture ["scroll"]`): `min-h-0` +
 * `flex-1` let it take the box a caller gives the root, and an unbounded root leaves it at its
 * content height and the page scrolls instead -- the same frame in both, never a clipped one.
 * `tabIndex` is the floor §2.1.1 puts under a scrollable region; the ring is inset so the box never
 * paints outside the frame that clips it.
 */
const BODY =
  'flex min-h-0 flex-col overflow-y-auto overscroll-contain px-3 ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-inset';

/**
 * One row's first line, and one tool step's line: ONE pitch for the whole transcript -- the author
 * line, the step line and every control on them stand at the same 44px floor. A transcript is read
 * down a column the way a diff is, and a caption line at 20px alternating with 44px controls is
 * exactly the broken pitch §42's diff removed for the same reason (`diff-view/DiffView.tsx`, FLOOR).
 */
const LINE = 'flex min-h-[var(--component-field-height)] min-w-0 flex-wrap items-center gap-2';

/**
 * The gutter the author's avatar and the steps hang in. It is reclaimed on a phone: §54 steps the
 * tool indent down to one guide line where the avatar is gone and the 40px column is not affordable.
 */
const GUTTER = 'ms-[var(--component-thread-gutter)] max-sm:ms-[var(--space-4)]';

/** §42's and §51's chip, character for character: the same box, the same word, the same ink. */
const PILL =
  'inline-flex min-h-[var(--component-field-height)] shrink-0 items-center gap-2 rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-card px-3';

/**
 * A step's state is a glyph AND a word AND a token; remove the colour and the five frames still
 * differ. The GLYPH and the WORD are §65's own -- the pack's registry names every one of them, and
 * `agent-trace`'s catalogue carries the word -- so a product adopting both shows the same five
 * frames for the same five states.
 */
const STEP_GLYPH: Record<string, string> = {
  queued: 'circle', running: 'loader', succeeded: 'check', failed: 'x', disabled: 'minus',
};
const TRACE_WORD: Record<string, string> = {
  queued: 'queued', running: 'running', succeeded: 'done', failed: 'failed', disabled: 'skipped',
};
const STEP_INK: Record<string, string> = {
  queued: 'text-text-muted', running: 'text-state-running', succeeded: 'text-state-succeeded',
  failed: 'text-state-failed', disabled: 'text-text-muted',
};

/** The thread's own two conditions worth a chip. `read-only` says itself in the notice and `unread`
 *  on the row, so neither takes a second word here. */
const CHIP: Record<'failed' | 'running', string> = { failed: 'circle-x', running: 'loader' };

/**
 * The turn's own surface. A conversation reads as one because the reader's turns and the other
 * participant's turns are laid out on OPPOSITE SIDES -- a position, which is a signal no reader has
 * to be able to see colour to receive. The two surfaces and the squared corner on the speaker's own
 * side are the second and third signals; the side itself is never carried by the tint alone.
 *
 * `rounded-ee`/`rounded-es` are LOGICAL corners, so the squared tail follows the writing direction
 * and the layout mirrors under `dir="rtl"` without a second rule.
 */
const TURN_MINE = 'rounded-lg rounded-ee-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-selected p-2';
const TURN_OTHER = 'rounded-lg rounded-es-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-card p-2';

/**
 * The turn's measure. Both sides are capped by the declared prose measure, and the reader's is capped
 * by the ratio too: on a phone the avatar column is reclaimed, so if a long turn could span the row
 * the two sides would share both edges and the tint would be the only thing telling them apart.
 * `min(80%, measure)` is a ratio AND a token, and whichever is smaller wins at every width.
 */
const MEASURE = 'max-w-[var(--component-thread-measure)]';
const MINE_MEASURE = 'max-w-[min(80%,var(--component-thread-measure))]';

/** Grouping: consecutive turns from one participant share one avatar and one name. */
type Group = { start: boolean; end: boolean };

/** Replaces the thread id placeholder in a storage key template.
 *
 * @param template - Key template with `<thread id>` placeholder.
 * @param id - Thread id to substitute.
 * @returns The resolved storage key.
 */
const key = (template: string, id: string): string => template.replace('<thread id>', id);
const STEPS_KEY = 'ui:chat:steps:<thread id>';
const READ_KEY = 'ui:chat:read:<thread id>';

/** Normalises an optional step list to an array.
 *
 * @param list - Step list or undefined.
 * @returns The step array.
 */
const asSteps = (list: ReadonlyArray<ChatStep> | undefined): ChatStep[] => (list ?? []) as ChatStep[];
/** Flattens a step tree to all of its steps.
 *
 * @param steps - Step tree to walk.
 * @returns Every step in the tree.
 */
const flatten = (steps: ReadonlyArray<ChatStep>): ChatStep[] => steps.flatMap((s) => [s, ...flatten(asSteps(s.children))]);

/**
 * Every disclosure the CURRENT data can name: one per message's step list, one per step at any depth.
 * §54's persistence rule is that a stored id which no longer names something in the data is DROPPED --
 * never carried forward, or the stored payload grows a shadow of every thread that was ever open.
 *
 * @param messages - Messages in the thread.
 * @param streamSteps - Steps of the streaming turn.
 * @returns Known disclosure keys.
 */
const disclosureKeys = (messages: ReadonlyArray<ChatMessage>, streamSteps: ReadonlyArray<ChatStep>): Set<string> => {
  const out = new Set<string>();
  for (const m of messages) {
    out.add(`${m.id}-open`);
    for (const s of flatten(asSteps(m.steps))) out.add(s.id);
  }
  for (const s of flatten(asSteps(streamSteps))) out.add(s.id);
  return out;
};

/**
 * §54: the stored payload is read only when it is an array of ids. A payload that is not is discarded
 * ENTIRELY -- never applied partially, never guessed at, and never a crash.
 *
 * @param raw - Stored payload.
 * @param known - Known disclosure keys.
 * @returns Valid stored ids.
 */
const restoredKeys = (raw: unknown, known: Set<string>): string[] => {
  if (!Array.isArray(raw)) return [];
  if (!raw.every((x): x is string => typeof x === 'string')) return [];
  return raw.filter((x) => known.has(x));
};

/**
 * §54/M10: the composer rides the visual viewport when the on-screen keyboard opens. The LAYOUT
 * viewport does not shrink for a keyboard, so `sticky bottom-0` alone leaves the field underneath it.
 * The measurement is the library's own, taken the way `drawer`, `popover`, `dialog` and `tooltip` take
 * it (`Drawer.tsx`'s `useVisualHeight`), inverted here: what the band owes is the space the keyboard
 * took at the BOTTOM, not the height that is left.
 *
 * @param active - Whether the keyboard inset should be tracked.
 * @returns Keyboard inset in pixels.
 */
function useKeyboardInset(active: boolean): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    const read = () => {
      const vv = window.visualViewport;
      const bottom = vv ? window.innerHeight - vv.height - vv.offsetTop : 0;
      setInset(bottom > 1 ? Math.round(bottom) : 0);
    };
    read();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', read);
    vv?.addEventListener('scroll', read);
    window.addEventListener('resize', read);
    return () => {
      vv?.removeEventListener('resize', read);
      vv?.removeEventListener('scroll', read);
      window.removeEventListener('resize', read);
    };
  }, [active]);
  return inset;
}
/** An instant the reader can read, or nothing -- `formatInstant` throws on a NaN, and a message whose
 *  timestamp is not an instant must never take the page down with it.
 *
 * @param locale - Locale to format in.
 * @param iso - ISO timestamp.
 * @returns The formatted instant, or null when invalid.
 */
const whenOf = (locale: string, iso: string): string | null => (Number.isFinite(Date.parse(iso)) ? formatInstant(locale, Date.parse(iso)) : null);

export const ChatThread = forwardRef<HTMLElement, ChatThreadProps>(function ChatThread(
  { id, messages, streaming = false, streamSteps = [], threadState = null, readOnly = false, onSend, onQuestion, onRetry, onStop, className, 'aria-label': ariaLabel, ...rest },
  ref,
) {
  const t = translatorFor('chat-thread');
  /** §65's words, from §65's catalogue: one vocabulary, two components, never two spellings. */
  const stepT = translatorFor('agent-trace');
  const locale = viewLocale();

  const [draft, setDraft] = useState('');
  const [asked, setAsked] = useState<string[]>([]);
  // Read persisted sets before first render so restored state lands in the first frame.
  const [expanded, setExpanded] = useState<string[]>(() =>
    restoredKeys(readKey(key(STEPS_KEY, id)), disclosureKeys(messages, streamSteps)));
  const [read, setRead] = useState<string | null>(() => {
    const mark = readKey(key(READ_KEY, id));
    return typeof mark === 'string' && Number.isFinite(Date.parse(mark)) ? mark : null;
  });
  useEffect(() => { writeKey(key(STEPS_KEY, id), expanded); }, [id, expanded]);
  useEffect(() => { if (read !== null) writeKey(key(READ_KEY, id), read); }, [id, read]);
  /**
   * The read mark is what clears `unread`, so it has to ADVANCE: a value only ever loaded and
   * re-persisted leaves every unread marker a one-way latch (the reported defect). It moves when the
   * reader reaches the transcript -- the body takes focus -- and only ever FORWARD, so a stale mark
   * cannot un-read a newer one.
   */
  const markRead = () => setRead((prev) => {
    const now = new Date().toISOString();
    return prev === null || Date.parse(now) > Date.parse(prev) ? now : prev;
  });

  const stepsOf = (m: ChatMessage): ChatStep[] =>
    m.id === messages[messages.length - 1]?.id && streaming ? [...asSteps(m.steps), ...asSteps(streamSteps)] : asSteps(m.steps);
  const allSteps = messages.flatMap((m) => flatten(stepsOf(m)));
  const running = allSteps.some((s) => s.state === 'running');
  const failed = allSteps.some((s) => s.state === 'failed') || threadState?.lastError != null || messages.some((m) => m.state === 'failed');
  const partial = streaming || threadState?.awaitingReply === true;
  const unread = messages.filter((m) => m.unread === true && (read === null || Date.parse(m.timestamp) > Date.parse(read)));
  const summarized = messages.some((m) => isSummarized(stepsOf(m), expanded, m.id));
  const loading = streaming && messages.length === 0;
  const empty = messages.length === 0 && !streaming;
  const tailId = messages[messages.length - 1]?.id ?? '';
  const titleId = `${id}-title`;
  const chip: 'failed' | 'running' | null = failed ? 'failed' : partial || running ? 'running' : null;

  /** `summarized` means the list is COLLAPSED -- so it clears when the list itself is opened, not only
   *  when an individual step inside it is.
   *
   * @param steps - Steps of the message.
   * @param open - Expanded disclosure ids.
   * @param messageId - Message id.
   * @returns True while the step list is summarized.
   */
  function isSummarized(steps: ChatStep[], open: string[], messageId: string): boolean {
    return steps.length > 1 && !open.includes(`${messageId}-open`) && steps.every((s) => !open.includes(s.id));
  }

  const stateList = [
    partial ? 'partial' : '', running ? 'running' : '', failed ? 'failed' : '', unread.length ? 'unread' : '',
    summarized ? 'summarized' : '', readOnly ? 'read-only' : '', loading ? 'loading' : '', empty ? 'empty' : '',
  ].filter(Boolean);

  const dispatch = (e: ReactKeyboardEvent<HTMLElement>) => {
    const el = e.target as HTMLElement;
    if (readOnly) return;
    if (e.key === 'Escape' && partial) {
      e.preventDefault();
      stop(tailId);
      return;
    }
    if (el.tagName !== 'TEXTAREA') return;
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      // Enter sends; Shift+Enter is a newline, and typing never sends.
      e.preventDefault();
      send();
      return;
    }
    if (e.key === 'ArrowUp' && draft === '') {
      const last = asked[asked.length - 1];
      if (last !== undefined) {
        e.preventDefault();
        setDraft(last);
      }
    }
  };

  const send = () => {
    const text = draft.trim();
    if (text === '' || readOnly || partial) return;
    setAsked((prev) => [...prev, text]);
    setDraft('');
    onSend?.(text);
  };

  /** §54's `onStop` and `onRetry` payloads are a turn's `messageId`. Before the first row there is no
   *  turn to name, so nothing is emitted rather than an empty id the page cannot resolve. */
  const stop = (messageId: string) => { if (messageId !== '') onStop?.(messageId); };
  const retry = (messageId: string) => { if (messageId !== '') onRetry?.(messageId); };

  const toggle = (k: string) => setExpanded((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));

  /**
   * `focus.return` -- "the composer after a message action". A row action is the start of the next
   * turn, and the row it was pressed on may leave the frame as its state changes (a retry takes the
   * failure away with it), so focus is placed where the reader is about to type rather than dropped
   * on the body. No composer (a read-only thread) means nowhere to return to: focus stays put.
   */
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const backToComposer = () => composerRef.current?.focus();
  /** The keyboard's own inset, measured while the composer is on the page (M10). */
  const keyboardInset = useKeyboardInset(!readOnly);

  /**
   * One tool step: §65's glyph, §65's word, the call's name, and the disclosure of the call's own
   * result. The disclosure is §12's `IconButton` -- icon-only with a name that says what it does,
   * which a `+`/`−` inside a framed `Button` cannot: that button re-slots an `Icon` into its LABEL
   * span unless the glyph carries `data-icon`, and it had no verb in its name at all.
   */
  const stepRow = (step: ChatStep): ReactNode => {
    const open = expanded.includes(step.id);
    const panelId = `${id}-${step.id}-result`;
    const word = stepT(TRACE_WORD[step.state] ?? 'queued');
    // Hide disclosure when there is no result; an empty box is a dead end.
    const result = step.toolCall?.result || step.output || '';
    const disclosable = result !== '';
    return (
      <li key={step.id} data-part="step" data-text="wrap" className={`flex min-w-0 flex-col gap-2 ${GUTTER}`}>
        <span className={LINE}>
          <Icon
            name={STEP_GLYPH[step.state] ?? 'circle'}
            size="sm"
            aria-hidden="true"
            className={`shrink-0 ${step.state === 'running' ? 'ds-spin' : ''}`}
          />
          <span className="min-w-28 flex-1 break-words text-caption text-text-body">{step.toolCall?.name ?? step.label}</span>
          {/* The label is visible text; the word and glyph state the step. */}
          <span data-part="state" data-text="whole" className={`shrink-0 whitespace-nowrap text-caption font-medium ${STEP_INK[step.state] ?? ''}`}>
            {word}
          </span>
          {disclosable && (
            <IconButton
              data-part="step-action"
              size="sm"
              style="ghost"
              label={open ? t('collapse') : t('expand')}
              aria-expanded={open}
              aria-controls={panelId}
              onActivate={() => toggle(step.id)}
              className="shrink-0"
            >
              <Icon
                name="chevron-right"
                size="sm"
                data-icon
                aria-hidden="true"
                className={`shrink-0 motion-safe:transition-transform motion-safe:duration-slow motion-safe:ease-standard ${open ? 'rotate-90' : ''}`}
              />
            </IconButton>
          )}
        </span>
        {step.state === 'running' && <span aria-hidden="true" className="ds-active-wash block h-1 w-full rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)]" />}
        {/* A collapsed panel stays in the DOM: collapsing is not deleting. */}
        <div
          id={panelId}
          data-part="summary"
          data-text="wrap"
          hidden={!open || !disclosable}
          className="ds-list-enter break-words rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] p-1 font-mono text-caption text-text-body"
        >
          {result}
        </div>
        {/* `error` is many: a step with nothing to report renders none. */}
        {step.state === 'failed' && (
          <span data-part="error" data-text="wrap" className="break-words text-caption text-error">
            {step.error ?? stepT('error')}
          </span>
        )}
        {/* A failed step retries by its own id, like a failed turn. */}
        {step.state === 'failed' && !readOnly && (
          <IconButton
            data-part="row-action"
            size="sm"
            style="outline"
            label={t('retry')}
            onActivate={() => { retry(step.id); backToComposer(); }}
            className="shrink-0 self-start"
          >
            <Icon name="rotate-ccw" size="sm" data-icon aria-hidden="true" />
          </IconButton>
        )}
      </li>
    );
  };

  /**
   * Consecutive turns from one participant are ONE group: the group's first row carries the avatar and
   * the name, the rest carry neither, so a run of answers does not repeat them line after line. The
   * key is the AUTHOR and not the role, because two people can take turns in the same side.
   */
  const sameSpeaker = (a: ChatMessage | undefined, b: ChatMessage | undefined): boolean =>
    a !== undefined && b !== undefined && a.author.id === b.author.id && a.role === b.role;
  const groupOf = (index: number): Group => ({
    start: !sameSpeaker(messages[index - 1], messages[index]),
    end: !sameSpeaker(messages[index], messages[index + 1]),
  });

  const row = (m: ChatMessage, index: number): ReactNode => {
    // Match the root: a row is partial when streaming or awaiting a reply.
    const isPartial = partial && m.id === messages[messages.length - 1]?.id;
    const steps = stepsOf(m);
    const open = expanded.includes(`${m.id}-open`);
    const isUnread = unread.some((u) => u.id === m.id);
    const failedRow = m.state === 'failed';
    const when = whenOf(locale, m.timestamp);
    const mine = m.role === 'user';
    const group = groupOf(index);
    // Follow-up shows on assistant rows only; read-only offers no sending action.
    const followsUp = !readOnly && !mine;
    /** The speaker's own surface: the reader's turn on one side, the other participant's on the other. */
    const surface = mine ? TURN_MINE : TURN_OTHER;
    const WIDTH = mine ? MINE_MEASURE : MEASURE;
    // The toolbar is many: no action means no toolbar and no dead gap.
    const actions = followsUp || (!readOnly && (failedRow || isPartial));
    return (
      <li
        key={m.id}
        data-part="row"
        data-row-id={m.id}
        data-side={mine ? 'mine' : 'other'}
        data-group={group.start ? (group.end ? 'single' : 'first') : group.end ? 'last' : 'middle'}
        aria-busy={isPartial ? 'true' : undefined}
        style={{ '--i': Math.min(index, 8) } as CSSProperties}
        className={`ds-row-enter flex min-w-0 gap-2 ${group.start ? 'pt-2' : 'pt-0'} pb-2`}
      >
        {/* Decorates an author row; grouped turns hide it except at start. */}
        <span
          data-part="avatar"
          aria-hidden="true"
          hidden={!group.start}
          className={`ds-bucket-in hidden min-h-[var(--component-field-height)] shrink-0 items-center sm:flex ${mine ? 'order-2' : ''}`}
        >
          <Avatar size="sm" name={m.author.name} src={m.author.avatar} />
        </span>
        {/* ms-auto packs the reader's turn at the inline end; logical, RTL-safe. */}
        {/* Neither side stretches; on phones the other turn aligns to the guide. */}
        <div className={`flex min-w-0 flex-col gap-2 motion-safe:transition-transform motion-safe:duration-base  ${surface} ${WIDTH} ${mine ? 'order-1 ms-auto' : 'max-sm:ms-[var(--space-4)]'}`}>
          <span className={LINE}>
            <span
              data-part="author"
              title={m.author.name}
              hidden={!group.start}
              className={`min-w-0 max-w-[40%] truncate text-caption ${isUnread ? 'font-semibold text-text-heading' : 'font-medium text-text-muted'}`}
            >
              {m.author.name}
            </span>
            {when !== null && (
              <time data-part="timestamp" dateTime={m.timestamp} className="shrink-0 whitespace-nowrap text-caption text-text-muted">{when}</time>
            )}
            {/* Unread uses three signals: heavier author, dot and sr-only word. */}
            {isUnread && (
              <span className="inline-flex shrink-0 items-center gap-1">
                <span aria-hidden="true" className="ds-unread-beacon size-2 rounded-full bg-info" />
                <span className="sr-only">{t('unread', { count: 1 })}</span>
              </span>
            )}
          </span>
          {m.quote != null && <p data-part="quote" data-text="wrap" className="break-words border-s-[length:var(--border-width-thin)] border-border-default ps-2 text-caption text-text-muted">{m.quote}</p>}
          <p data-part="body-text" data-text="wrap" className="break-words text-body text-text-body">
            {m.body}
            {/* The caret's box needs an explicit height to paint. */}
            {isPartial && <span aria-hidden="true" className="ds-caret ms-1 inline-block h-[1em] w-[var(--component-caret-width)] bg-current align-text-bottom" />}
          </p>
          {failedRow && m.error != null && m.error !== '' && (
            <span data-part="error" data-text="wrap" className="break-words text-caption text-error">{m.error}</span>
          )}
          {steps.length > 0 && (
            <>
              {steps.length > 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  data-part="summary-chip"
                  data-part-label=""
                  aria-expanded={open}
                  aria-controls={`${id}-${m.id}-steps`}
                  onActivate={() => toggle(`${m.id}-open`)}
                  className="cursor-pointer self-start"
                >
                  <Icon
                    name="chevron-right"
                    size="sm"
                    data-icon
                    aria-hidden="true"
                    className={`shrink-0 motion-safe:transition-transform motion-safe:duration-slow motion-safe:ease-standard ${open ? 'rotate-90' : ''}`}
                  />
                  <span className="whitespace-nowrap">{t('summarized', { count: steps.length })}</span>
                </Button>
              )}
              <ol id={`${id}-${m.id}-steps`} hidden={steps.length > 1 && !open} className="flex min-w-0 flex-col gap-2">
                {steps.map(stepRow)}
              </ol>
            </>
          )}
          {actions && <div data-part="toolbar" className="flex flex-wrap items-center gap-2">
            {followsUp && (
              <Button
                variant="outline"
                size="sm"
                data-part="row-action"
                onActivate={() => { onQuestion?.({ messageId: m.id, text: m.body }); backToComposer(); }}
                className="cursor-pointer"
              >
                <span className="whitespace-nowrap">{t('followUp')}</span>
              </Button>
            )}
            {!readOnly && failedRow && (
              <IconButton
                data-part="row-action"
                size="sm"
                style="outline"
                label={t('retry')}
                onActivate={() => { retry(m.id); backToComposer(); }}
                className="shrink-0"
              >
                <Icon name="rotate-ccw" size="sm" data-icon aria-hidden="true" />
              </IconButton>
            )}
            {!readOnly && isPartial && (
              <IconButton
                data-part="row-action"
                size="sm"
                style="outline"
                label={t('stop')}
                onActivate={() => { stop(m.id); backToComposer(); }}
                className="shrink-0"
              >
                <Icon name="square" size="sm" data-icon aria-hidden="true" />
              </IconButton>
            )}
          </div>}
        </div>
      </li>
    );
  };

  return (
    <section
      {...rest}
      ref={ref}
      id={id}
      data-ui="chat-thread"
      data-part="root"
      data-state={stateList.join(' ')}
      onKeyDown={dispatch}
      className={`${ROOT} motion-safe:active:animate-[ds-save-pop_var(--duration-slow)_var(--easing-standard)] ${className ?? ''}`}
    >
      <div data-part="header" className={HEADER}>
        {/* Single line, ellipsised; the full id stays in title. */}
        <span id={titleId} title={threadState?.threadId} className="min-w-0 flex-1 truncate text-body font-medium text-text-heading">{threadState?.threadId ?? ''}</span>
        {chip !== null && (
          <span data-part="state" data-text="whole" className={`ds-flag-pop ${PILL}`} style={{ color: `var(--color-state-${chip})` }}>
            <Icon name={CHIP[chip]} size="sm" aria-hidden="true" className={`shrink-0 ${chip === 'running' ? 'ds-spin' : ''}`} />
            <span className="whitespace-nowrap text-caption font-medium">{t(chip)}</span>
          </span>
        )}
      </div>

      {/* The log scroller is always named by aria-label or title; focus marks read. */}
      <div
        data-part="body"
        data-part-label=""
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel === undefined ? titleId : undefined}
        onFocus={markRead}
        tabIndex={0}
        className={`${BODY} ${messages.length > 0 ? 'flex-1' : ''}`}
      >
        <ol className="flex min-w-0 flex-col">
          {messages.map((m, index) => row(m, index))}
        </ol>
      </div>

      {/* Skeleton is decorative and reserves each transcript row's height. */}
      <div aria-hidden="true" data-part="skeleton" hidden={!loading} className="flex flex-col gap-2 px-3 py-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} variant="line" className="h-[var(--component-field-height)]" />
        ))}
      </div>

      {/* `empty`: the composed §19 state says it, in words. */}
      <div data-part="empty" data-text="wrap" hidden={!empty} className="p-3">
        <EmptyState description={t('empty')} />
      </div>

      {/* Failed turn: composed ErrorState carries the message and retry. */}
      <span data-part="error" data-text="wrap" hidden={threadState?.lastError == null} className="block border-t-[length:var(--border-width-hairline)] border-border-default p-2">
        <ErrorState
          message={threadState?.lastError ?? ''}
          // The frame retry acts on the last turn and shares the row action part.
          retryPart="row-action"
          onRetry={() => retry(tailId)}
        />
      </span>

      {/* Read-only notice replaces the composer; wrapper keeps the notice part. */}
      <div data-part="notice" data-text="wrap" hidden={!readOnly} className="border-t-[length:var(--border-width-hairline)] border-border-default p-2">
        <InlineAlert tone="info" description={t('readOnly')} />
      </div>

      {/* Opaque composer over the scrolling transcript keeps field contrast fixed. */}
      {!readOnly && (
        <div
          // Inline inset: safe-area and gap are tokens, keyboard inset is measured.
          style={{ paddingBottom: `calc(env(safe-area-inset-bottom) + var(--space-2) + ${keyboardInset}px)` }}
          className="sticky bottom-0 flex items-end gap-2 border-t-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2"
        >
          {/* flex-1 gives the field the row width; textarea carries three rules. */}
          <InputTextarea
            ref={composerRef}
            data-part="control"
            value={draft}
            onChange={setDraft}
            rows={1}
            aria-label={t('placeholder')}
            placeholder={t('placeholder')}
            enterKeyHint="send"
            className={
              'min-w-0 flex-1 ' +
              '[&_textarea]:min-h-[var(--component-field-height)] ' +
              '[&_textarea]:max-h-[var(--component-composer-max-height)] ' +
              '[&_textarea]:field-sizing-content'
            }
          />
          {/* Actions use the root's gap margin to align with the control. */}
          {partial ? (
            <IconButton
              data-part="composer-action"
              size="md"
              style="solid"
              label={t('stop')}
              onActivate={() => stop(tailId)}
              className="mb-[var(--space-2)] shrink-0"
            >
              <Icon name="square" size="md" data-icon aria-hidden="true" />
            </IconButton>
          ) : (
            <IconButton
              data-part="composer-action"
              size="md"
              style="solid"
              label={t('send')}
              onActivate={send}
              className="mb-[var(--space-2)] shrink-0"
            >
              <Icon name="send" size="md" data-icon aria-hidden="true" />
            </IconButton>
          )}
        </div>
      )}
    </section>
  );
});
