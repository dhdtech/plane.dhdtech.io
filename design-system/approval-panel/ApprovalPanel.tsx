/** Approval panel component for verdict, rationale and delegation decisions. */
import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';
import { ArrowUp, Check, LoaderCircle, Undo2, X } from 'lucide-react';
import { Button, type ButtonProps } from '../button/Button';
import { Divider, type DividerProps } from '../divider/Divider';
import { InputRadioGroup } from '../input-radio-group/InputRadioGroup';
import { InputSelect } from '../input-select/InputSelect';
import { InputTextarea } from '../input-textarea/InputTextarea';
import { Label } from '../label/Label';
import { translatorFor } from '../messages';
import type { Actor, Option, RecordRef, Verdict } from '../types';
import { core, decisionState, draftOf, readOnly, requiresRationale, VERDICT_TONE, type APProps } from '../core/approval-panel/core';
import { isEmpty } from '../core/_shared/required/core';
import { useCore } from '../core/_kit/use-core';
import { viewLocale } from '../core/_shared/date/relative';

export interface ApprovalPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSubmit' | 'role'> {
  subject: RecordRef;
  verdicts: readonly Verdict[];
  rationale?: string;
  reasonCodes?: readonly Option[] | null;
  delegatees?: readonly Actor[] | null;
  decision?: Verdict | null;
  saving?: boolean;
  error?: string | null;
  onDecision?: (payload: { verdictId: string; rationale: string; reasonCode: string | null; delegateeId: string | null }) => void;
  onCancel?: () => void;
}

/** The glyph each outcome carries: the colour is behind the word and the mark, never instead of them. */
const MARK: Record<string, typeof Check> = { approved: Check, rejected: X, escalated: ArrowUp, returned: Undo2 };
/** The declared word per committed state, and the message key it renders through. */
const WORD: Record<string, string> = { approved: 'approved', rejected: 'rejected', escalated: 'escalated', returned: 'returned', pending: 'pending' };
/** The message a verdict control falls back to when the page names none. */
const FALLBACK: Record<string, string> = { approved: 'approve', rejected: 'reject', escalated: 'escalate', returned: 'escalate' };

/** The commit control: the primitive's own `primary` variant carries the colour, so this adds only the
 *  layout, the focus ring and the disabled tone -- and `w-fit` keeps the column from stretching it to
 *  the panel's full width. The earlier copy declared `bg-surface-raised` and `text-text-body` here as
 *  well; against the variant's `bg-surface-brand`/`text-text-on-brand` the two pairs resolved to
 *  white-on-white and the commit rendered invisible. */
const CONTROL =
  'w-fit min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center gap-2 ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default cursor-pointer aria-disabled:cursor-not-allowed aria-disabled:opacity-[var(--opacity-disabled)] ' +
  'motion-safe:active:scale-[var(--motion-press-scale)]  motion-safe:transition-[transform,scale,translate] motion-safe:duration-aggressive motion-safe:ease-standard';

/** The two optional selects ride in a WRAPPING GRID at the control's own declared width: two columns while
 *  the frame holds two of them, one column the moment it does not, and never a horizontal scrollbar. The
 *  track's `minmax(0, …)` floor is what lets the single column give way when the frame is narrower than the
 *  control itself -- a bare `var(--component-select-width)` track would have kept its 280 px and pushed the
 *  panel sideways. */
const SELECTS =
  'grid w-full gap-3 grid-cols-[repeat(auto-fit,minmax(0,var(--component-select-width)))]';

const ROOT =
  'flex w-full flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-strong bg-surface-raised p-4 shadow-md';

/** The composed parts: the commit control is §12's Button and the rule before it §26's Divider. */
const CONTROL_PART = { 'data-part': 'commit' } as ButtonProps;
const SEPARATOR_PART = { 'data-part': 'separator' } as DividerProps;

/** Format an ISO timestamp for a locale.
 * @param locale - Locale used for formatting.
 * @param iso - ISO timestamp or null.
 * @returns Formatted date and time, or an empty string.
 */
const instant = (locale: string, iso: string | null | undefined): string =>
  iso && Number.isFinite(Date.parse(iso))
    ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(Date.parse(iso))
    : '';

export const ApprovalPanel = forwardRef<HTMLDivElement, ApprovalPanelProps>(function ApprovalPanel(
  {
    subject, verdicts, rationale = '', reasonCodes = null, delegatees = null, decision = null, saving = false, error = null,
    onDecision, onCancel, className, ...rest
  },
  ref,
) {
  const t = translatorFor('approval-panel');
  /** The composed field's own copy: the panel's catalogue declares no `required` of its own. */
  const fieldT = translatorFor('input-textarea');
  const props = { subject, verdicts, rationale, reasonCodes, delegatees, decision, saving, error } as unknown as APProps;
  const { attrs, env, state: ui, states, dispatch, press } = useCore(core, props, (emit) => {
    if (emit.name === 'onDecision') {
      onDecision?.(emit.payload as { verdictId: string; rationale: string; reasonCode: string | null; delegateeId: string | null });
    }
    if (emit.name === 'onCancel') onCancel?.();
  });

  const locked = readOnly(props);
  const draft = draftOf(ui, props);
  /** Whether the verdict chosen demands a rationale -- the field is required only for the ones that say so. */
  const requiring = requiresRationale(ui, props);
  const committed = decision ? decisionState({ ...decision, reasonCode: decision.reasonCode ?? null, rationale: decision.rationale ?? '' }) : null;
  /** The delegate named in the record: resolved against the list, the raw id when it is not there. */
  const delegatee = decision?.delegateeId ? (delegatees ?? []).find((a) => a.id === decision.delegateeId)?.name ?? decision.delegateeId : null;
  const locale = viewLocale();
  const busy = states.includes('saving');

  return (
    <div
      {...rest}
      ref={ref}
      {...attrs.root}
      data-ui="approval-panel"
      data-part="root"
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <form
        data-part="panel"
        {...attrs.panel}
        className="flex w-full flex-col gap-3"
        // The panel decides whether a decision leaves; do not pre-empt it natively.
        noValidate
        onSubmit={(event) => { event.preventDefault(); dispatch({ type: 'submit' }); }}
        // Escape dismisses and Mod+Enter commits from anywhere in the panel.
        onKeyDown={(event) => {
          if (event.key === 'Escape') press('Escape');
          else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); press('Mod+Enter'); }
        }}
      >
        {/* The rationale is required only while a requiring verdict is chosen. */}
        <InputTextarea
          data-part="field"
          {...attrs.field}
          rows={3}
          enterKeyHint="enter"
          // The primitive owns aria-required/aria-invalid from required and validation.
          required={requiring}
          // disabled is real: an inoperable control must refuse clicks while saving.
          disabled={busy}
          label={t('rationale')}
          // aria-label names it once; the visible label still has it (WCAG 2.5.3).
          aria-label={t('rationale')}
          helper={t('rationaleHelper')}
          error={ui.tried && requiring && isEmpty(draft.rationale) ? fieldT('required') : null}
          // One column: the field shares a left edge and width with the selects below.
          style={{ '--i': 0 } as CSSProperties}
          className="w-full! min-h-[var(--component-field-height)] ds-field-enter [animation-duration:var(--duration-aggressive)] [animation-delay:calc(var(--i)*var(--stagger-step))] [animation-timing-function:var(--easing-standard)]"
          value={draft.rationale}
          onChange={(text) => dispatch({ type: 'type', text })}
        />

        {/* The reason code and delegation are optional and share one wrapping grid. */}
        <div data-part="selects" style={{ '--i': 1 } as CSSProperties} className={`${SELECTS} ds-field-enter [animation-duration:var(--duration-aggressive)] [animation-delay:calc(var(--i)*var(--stagger-step))] [animation-timing-function:var(--easing-standard)]`}>
          <InputSelect
            data-part="value"
            {...attrs.value}
            // A real disabled: the select must refuse the click while saving.
            disabled={busy}
            label={t('reasonCode')}
            helper={t('valueHelper')}
            placeholder={t('selectPlaceholder')}
            options={reasonCodes ? [...reasonCodes] : null}
            value={draft.reasonCode ?? ''}
            onChange={(chosen) => {
              const next = typeof chosen === 'string' ? chosen : chosen && 'value' in chosen ? chosen.value : '';
              dispatch({ type: 'reason', value: next === '' ? null : next });
            }}
            className="w-[var(--component-select-width)]! min-w-0 max-w-full"
          />
          <InputSelect
            data-part="delegate"
            {...attrs.delegate}
            disabled={busy}
            label={t('delegatee')}
            helper={t('delegateHelper')}
            placeholder={t('selectPlaceholder')}
            options={delegatees ? delegatees.map((a) => ({ value: a.id, label: a.name })) : null}
            value={draft.delegateeId ?? ''}
            onChange={(chosen) => {
              const next = typeof chosen === 'string' ? chosen : chosen && 'value' in chosen ? chosen.value : '';
              dispatch({ type: 'delegate', id: next === '' ? null : next });
            }}
            className="w-[var(--component-select-width)]! min-w-0 max-w-full"
          />
        </div>

        <Divider {...SEPARATOR_PART} className="ds-active-wash [animation-duration:var(--duration-aggressive)] [animation-timing-function:var(--easing-standard)]" />

        {/* The decision is a labelled, single-choice group above the commit. */}
        <div data-part="verdict-group" {...attrs.verdictGroup} style={{ '--i': 2 } as CSSProperties} className="flex w-full flex-col gap-2 ds-field-enter [animation-duration:var(--duration-aggressive)] [animation-delay:calc(var(--i)*var(--stagger-step))] [animation-timing-function:var(--easing-standard)]">
          <Label bare data-part="verdict-label" {...attrs.verdictLabel} className="text-caption font-medium text-text-heading">
            {t('verdictLabel')}
          </Label>
          {/* No verdict is offered: the caption says why nothing can be decided. */}
          {verdicts.length === 0 ? (
            <p data-part="empty" className="break-words text-caption text-text-muted">{t('verdictsEmpty')}</p>
          ) : (
          <InputRadioGroup
            data-part="verdict-choice"
            // Laid out across in an auto-fitting grid, like the selects above it.
            inline
            aria-labelledby={`${env.baseId}-verdict-label`}
            name={`${env.baseId}-verdict`}
            options={verdicts.map((v, index) => ({
              value: v.id ?? String(index),
              label: v.label ?? t(FALLBACK[v.outcome] ?? 'approve'),
              tone: VERDICT_TONE[v.outcome] ?? null,
            })) as Option[]}
            value={draft.verdictId ?? ''}
            disabled={busy}
            onChange={(id) => dispatch({ type: 'verdict', id })}
          />
          )}
        </div>

        {/* error sits above the commit control and the panel stays editable. */}
        <div data-part="error" {...attrs.error} className={`break-words text-caption text-error ${error ? 'ds-error-shake' : ''}`}>{error ?? ''}</div>

        {/* The commit: the decision leaves here and not before. */}
        <Button
          {...CONTROL_PART}
          type="submit"
          {...(attrs.control as unknown as ButtonProps)}
          variant="primary"
          size="md"
          loading={busy}
          className={CONTROL}
        >
          <span className="whitespace-nowrap">{t('submit')}</span>
        </Button>
      </form>

      {/* The who and when: what the case shows a year later. */}
      <div data-part="decision" {...attrs.decision} className="flex flex-wrap items-center gap-2">
        <span
          key={committed ?? 'pending'}
          data-part="badge"
          {...attrs.badge}
          aria-label={t(WORD[committed ?? 'pending']!)}
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default px-2 py-1 text-caption font-medium ds-check-pop"
          // State ink falls back to the tone token when the palette has no ink yet.
          style={{ color: committed ? `var(--color-state-${committed}, var(--color-info))` : 'var(--color-text-muted)' }}
        >
          {committed ? (() => { const Glyph = MARK[committed]!; return <Glyph aria-hidden="true" focusable="false" className="size-[var(--icon-size-sm)] shrink-0" />; })() : null}
          <span>{t(WORD[committed ?? 'pending']!)}</span>
        </span>
        {/* text: wrap -- a name wraps to a second line rather than truncating. */}
        <span data-part="actor" {...attrs.actor} className="break-words text-caption text-text-body">{decision?.actor?.name ?? ''}</span>
        {/* The delegate the case was routed to. */}
        {delegatee ? (
          <span data-part="delegatee" className="break-words text-caption text-text-body">{delegatee}</span>
        ) : null}
        <time data-part="timestamp" {...attrs.timestamp} className="whitespace-nowrap text-caption text-text-muted">
          {instant(locale, decision?.at)}
        </time>
      </div>

      {/* indicator: the running mark, hidden whenever nothing is running. */}
      <span data-part="indicator" {...attrs.indicator} className={`inline-flex items-center gap-2 whitespace-nowrap rounded-[var(--component-badge-radius)] text-caption text-state-running ${busy ? 'ds-save-breathe' : ''}`}>
        {busy ? (
          <>
            <LoaderCircle aria-hidden="true" focusable="false" className="size-[var(--icon-size-sm)] shrink-0 ds-spin" />
            <span>{t('saving')}</span>
          </>
        ) : null}
      </span>
    </div>
  );
});
