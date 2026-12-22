/** React binding for the setup checklist component. */
// Checklist completes each item itself, deep-links, and persists completion.
import { Fragment, forwardRef, useEffect, useMemo, useRef, type ComponentPropsWithRef, type CSSProperties } from 'react';
import { Check, CircleAlert, Loader, Minus } from 'lucide-react';
import { Button } from '../button/Button';
import { Divider } from '../divider/Divider';
import { Icon } from '../icon/Icon';
import { InputCheckbox } from '../input-checkbox/InputCheckbox';
import { Label } from '../label/Label';
import type { ChecklistItem } from '../types';
import type { Attrs } from '../core/_kit/core';
import { textRule } from '../core/_kit/text';
import { useCore } from '../core/_kit/use-core';
import { formatInstant, viewLocale } from '../core/_shared/date/relative';
import { translatorFor } from '../messages';
import {
  completeOf, core, doneOf, firstOpen, itemAttrs, progressOf, statusOf,
  type SCAction, type SCProps, type SCState,
} from '../core/setup-checklist/core';
import { toReactAttrs as dom } from '../core/_kit/attrs';

export interface SetupChecklistProps extends Omit<ComponentPropsWithRef<'section'>, 'onChange' | 'title'> {
  /** The instance key of the persisted completion set (`ui:setup-checklist:completed:<checklist id>`). */
  id: string;
  items: readonly ChecklistItem[];
  storageVersion?: number;
  title?: string | null;
  /** The states `items` cannot express: `loading` while the checklist is fetched, `error` when it cannot
   *  load, `disabled` while a dependency outside the list is unfinished. */
  status?: readonly string[];
  onComplete?: (item: ChecklistItem) => void;
  onDeepLink?: (href: string) => void;
  onReset?: () => void;
  onRetry?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default';

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body';
const HEADER = 'flex w-full min-w-0 max-w-full flex-wrap items-center gap-2';

/** text: single -- the title is one line, with the whole one in `title` and in the region's name. */
const TITLE = 'min-w-0 max-w-full flex-1 truncate text-body font-semibold text-text-heading';
const COUNT = 'shrink-0 whitespace-nowrap text-caption text-text-muted';
// The word and spinner share one line so the header never shifts on check start.
const CHECKING = 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-caption text-state-running';

const BODY = 'm-0 flex w-full min-w-0 max-w-full list-none flex-col gap-[var(--component-checklist-row-gap)] p-0';
const ROW = 'flex w-full min-w-0 max-w-full flex-wrap items-start gap-2';

/** The status glyph sits at icon.size.sm, keeps its box, and is top-aligned to the label's first line. */
const GLYPH = 'mt-1 shrink-0 [&>svg]:block';
const GLYPH_TONE: Record<string, string> = {
  pending: 'text-state-pending',
  running: 'text-state-running',
  succeeded: 'text-state-succeeded',
  failed: 'text-state-failed',
  skipped: 'text-state-skipped',
};

const CONTENT = 'flex min-w-0 flex-1 flex-col gap-1';

/** The control leads the row in the DOM and on screen, so the focus path and the eye agree; the box itself
 *  is §7's InputCheckbox, so this declares only the slot it fills: its 44px target and the top alignment to
 *  the label's first line. */
const CONTROL =
  'mt-1 size-[var(--component-field-height)] shrink-0 ' +
  'aria-[disabled=true]:cursor-not-allowed aria-[disabled=true]:[opacity:var(--opacity-muted)]';

const LABEL = 'min-w-0 max-w-full text-body text-text-body';
const BADGE = 'shrink-0 whitespace-nowrap rounded-[var(--component-badge-radius)] bg-surface-hover px-2 text-caption text-text-muted';
const CAPTION = 'block w-full max-w-full break-words text-body text-text-muted';
const HELPER = 'block w-full max-w-full break-words text-body text-error';
// Inline self-start so the focus ring hugs the label; min-height keeps the 44px floor.
const LINK = `inline-flex max-w-full min-h-[var(--component-field-height)] items-center self-start whitespace-nowrap rounded-sm text-body text-text-link underline ${FOCUS}`;
const STAMP = 'block w-full max-w-full whitespace-nowrap text-caption text-text-muted';
const FOOTER = 'flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 text-body text-text-muted';

/** One placeholder bar. Three of them stack to the label line, the caption line and the link line a real
 *  row carries, so the skeleton row is the loaded row's height rather than the control's. */
const SKELETON =
  'block rounded-sm bg-surface-hover ds-skeleton-shimmer [animation-delay:calc(var(--i)*var(--stagger-step))] ' +
  '[background-image:linear-gradient(90deg,transparent,color-mix(in_srgb,var(--color-surface-raised)_55%,transparent),transparent)]';

const BUTTON =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  `bg-surface-raised px-3 text-sm font-medium whitespace-nowrap text-text-body ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)]';

const ICON_SM = 'size-[var(--icon-size-sm)]';

/**
 * The one glyph per status: a ring, a spinner, a check, a cross, a dash.
 *
 * @param props - Status value to render a glyph for.
 * @returns The rendered status glyph.
 */
function Glyph({ status }: { status: string }) {
  if (status === 'running') return <Loader width={16} height={16} className={`${ICON_SM} ds-spin`} />;
  if (status === 'succeeded') return <Check width={16} height={16} className={ICON_SM} />;
  if (status === 'failed') return <CircleAlert width={16} height={16} className={ICON_SM} />;
  if (status === 'skipped') return <Minus width={16} height={16} className={ICON_SM} />;
  // `pending` is the empty control: an open ring, never a glyph that claims an outcome.
  return <span className="block size-[var(--icon-size-sm)] rounded-full border-[length:var(--border-width-thin)] border-current" />;
}

export const SetupChecklist = forwardRef<HTMLElement, SetupChecklistProps>(function SetupChecklist(
  { id, items, storageVersion = 1, title = null, status, onComplete, onDeepLink, onReset, onRetry, className, ...rest },
  ref,
) {
  const t = translatorFor('setup-checklist');
  const locale = viewLocale();
  const props: SCProps = { id, items, storageVersion, title, status };
  const controlRefs = useRef<Array<HTMLInputElement | null>>([]);
  const entered = useRef(false);

  const binding = useCore<SCProps, SCState, SCAction>(core, props, (event) => {
    if (event.name === 'onComplete') onComplete?.(event.payload as ChecklistItem);
    if (event.name === 'onReset') onReset?.();
    if (event.name === 'onRetry') onRetry?.();
  });
  const { attrs, state } = binding;

  const list = useMemo(() => items ?? [], [items]);
  const { done, total } = progressOf(state, props);
  const complete = completeOf(state, props);
  const halted = (status ?? []).includes('error');
  const loading = (status ?? []).includes('loading');
  const blocked = (status ?? []).includes('disabled');
  const failedAt = list.find((item) => statusOf(state, item) === 'failed') ?? null;
  // A barred checklist names the item that is holding the rest up.
  const blocker = blocked ? firstOpen(props, state) : null;

  // focus.entry: focus the first incomplete item's control once on mount.
  const initial = useRef({ props, state, list });
  useEffect(() => {
    if (entered.current) return;
    entered.current = true;
    const open = firstOpen(initial.current.props, initial.current.state);
    if (!open) return;
    controlRefs.current[initial.current.list.findIndex((item) => item.id === open.id)]?.focus({ preventScroll: true });
  }, []);

  // Page moves item off pending; answered clears the id so host status is the signal.
  useEffect(() => {
    const answered = state.checking.filter((id) => {
      const item = list.find((entry) => entry.id === id);
      return !!item && item.status !== 'pending';
    });
    if (answered.length) binding.dispatch({ type: 'answered', ids: answered });
  }, [list, state.checking, binding.dispatch]);

  return (
    <section
      {...rest}
      ref={ref}
      className={[ROOT, 'ds-suspends', className].filter(Boolean).join(' ')}
      data-ui="setup-checklist"
      data-part="root"
      {...dom(attrs.root)}
    >
      <header {...dom(attrs.header)} data-part="header" className={HEADER}>
        <span {...dom(attrs.title)} data-part="title" className={TITLE} title={title ?? undefined}>
          {title}
        </span>
        {/* Announced politely when it changes, computed from item completion. */}
        <span {...dom(attrs['progress-count'])} data-part="progress-count" className={COUNT}>
          {t('progress', { done, total })}
        </span>
        <span {...dom(attrs.indicator)} data-part="indicator" className={CHECKING}>
          {/* Reduced motion freezes the spinner; the Checking word stays readable. */}
          <Loader width={16} height={16} className={`${ICON_SM} shrink-0 ds-spin`} aria-hidden focusable={false} />
          <span className="whitespace-nowrap">{t('checking')}</span>
        </span>
      </header>

      {/* Skeleton rows match loaded item height, not the control's 44px. */}
      {loading
        ? [0, 1, 2].map((index) => (
            <div key={index} data-part="skeleton" aria-hidden="true" className="flex w-full min-w-0 max-w-full flex-col gap-1">
              <span className={`${SKELETON} h-[calc(var(--type-body-size)*var(--type-body-line-height))] w-2/3`} style={{ '--i': index } as CSSProperties} />
              <span className={`${SKELETON} h-[calc(var(--type-body-size)*var(--type-body-line-height))] w-1/3`} style={{ '--i': index } as CSSProperties} />
              <span className={`${SKELETON} h-[var(--component-field-height)] w-1/4`} style={{ '--i': index } as CSSProperties} />
            </div>
          ))
        : null}

      <ol {...dom(attrs.body)} data-part="body" className={BODY}>
        {list.map((item, index) => {
          const parts = itemAttrs(state, props, binding.env, index);
          const status_ = statusOf(state, item);
          const done_ = doneOf(state, item);
          // Checked only when genuinely done; an in-flight check reads mixed.
          const checkedNow = done_;
          const rule = textRule('clamp:2', item.label);
          const helper = status_ === 'failed' ? item.description ?? item.label : blocker && !done_ ? blocker.label : '';
          return (
            <li
              key={item.id}
              {...dom(parts.item)}
              data-part="checklist-item"
              data-text="wrap"
              className={[ROW, 'ds-row-enter', '[animation-delay:calc(var(--i)*var(--stagger-step))]'].join(' ')}
              style={{ '--i': Math.min(index, 8) } as CSSProperties}
            >
              {/* Separator sits in the row since ol allows only li; data-part kept. */}
              {index > 0 ? <Divider data-part="separator" /> : null}
              <InputCheckbox
                {...dom(parts.control)}
                data-part="control"
                className={`${CONTROL} motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-transform`}
                // Control named by visible label and the same text as its own name.
                aria-label={item.label}
                aria-describedby={parts.control['aria-describedby'] as string | undefined}
                ref={(node) => {
                  controlRefs.current[index] = node;
                }}
                value={checkedNow}
                indeterminate={status_ === 'running'}
                onChange={(next) => {
                  // Verified item is evidence: aria-disabled and clicks are no-ops.
                  if (item.status === 'succeeded' || status_ === 'running' || blocked) return;
                  if (next) binding.dispatch({ type: 'check', id: item.id });
                  else binding.dispatch({ type: 'uncheck', id: item.id });
                }}
              />
              <span data-part="icon" className={[GLYPH, GLYPH_TONE[status_] ?? ''].join(' ')} aria-hidden="true">
                <Glyph status={status_} />
              </span>
              <div className={CONTENT}>
                <span className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2">
                  {/* text: clamp:2 -- two lines then truncated; label in name. */}
                  <Label
                    bare
                    {...dom(parts.label)}
                    data-part="label"
                    htmlFor={parts.control.id as string}
                    data-text="clamp:2"
                    className={[LABEL, rule.className].join(' ')}
                    title={rule.title ?? item.label}
                    style={rule.style}
                  >
                    {item.label}
                  </Label>
                  <span data-part="badge" className={`${BADGE} ds-flag-pop`}>
                    {item.required ? t('required') : t('optional')}
                  </span>
                </span>
                <span {...dom(parts.caption)} data-part="caption" data-text="wrap" className={CAPTION} hidden={!item.description}>
                  {item.description}
                </span>
                <span {...dom(parts.helper)} data-part="helper" data-text="wrap" className={`${HELPER} ds-shiver`} hidden={!helper}>
                  {helper}
                </span>
                {item.href ? (
                  // Real link; preventDefault only when onDeepLink is set.
                  <a
                    data-part="link"
                    className={LINK}
                    href={item.href}
                    title={item.href}
                    onClick={(event) => {
                      // Prevent default with onDeepLink only; else follow href.
                      if (!onDeepLink) return;
                      event.preventDefault();
                      onDeepLink(item.href!);
                    }}
                  >
                    {t('open')}
                  </a>
                ) : null}
                {item.verifiedAt ? (
                  // Instant in the reader's locale, never the raw ISO string.
                  <time data-part="timestamp" className={STAMP} dateTime={item.verifiedAt}>
                    {formatInstant(locale, Date.parse(item.verifiedAt))}
                  </time>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <div {...dom(attrs.empty)} data-part="empty" data-text="wrap" className="m-0 block w-full max-w-full text-body text-text-muted break-words">
        {t('empty')}
      </div>

      <div {...dom(attrs.error)} data-part="error" data-text="wrap" className="m-0 flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 text-body text-error break-words">
        <span>{halted ? t('error') : failedAt ? failedAt.description ?? failedAt.label : ''}</span>
      </div>

      <Button {...dom(attrs.retry)} data-part="retry" variant="outline" className="cursor-pointer motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-transform" onActivate={() => binding.dispatch({ type: 'retry' })}>
        <Icon name="refresh-cw" data-icon data-part="icon" aria-hidden focusable={false} />
        <span className="whitespace-nowrap">{t('retry')}</span>
      </Button>

      <footer {...dom(attrs.footer)} data-part="footer" className={FOOTER}>
        <span className="whitespace-nowrap">{complete ? t('complete') : ''}</span>
        <Button {...dom(attrs.reset)} data-part="reset" variant="outline" className="cursor-pointer motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-transform" onActivate={() => binding.dispatch({ type: 'reset' })}>
          {t('reset')}
        </Button>
      </footer>
    </section>
  );
});
