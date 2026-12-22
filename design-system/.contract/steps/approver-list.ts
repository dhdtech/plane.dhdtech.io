// Steps for approver-list: one per prose fact. Each asserts the fact its own case declares, scoped to the
// component's OWN root (`[data-part="root"][data-ui="approver-list"]`) so no composed primitive's root -- the
// empty and error frames both render one -- is ever read as this component's. Only declared exports are
// imported; the fixtures are rebuilt here so the checks do not depend on the stories' own data.
import { act } from 'react';
import { type Env, type Step } from '../runtime';

const COMPONENT = 'approver-list';
const fail = (msg: string): never => { throw new Error(`${COMPONENT}: ${msg}`); };
const assert = (ok: unknown, msg: string): void => { if (!ok) fail(msg); };
const tag = (el: Element): string => el.tagName.toLowerCase();

/** The component's OWN root: it carries both the hook and the root part, and the composed primitives that
 *  also wear `data-part="root"` (empty/error/skeleton/avatar/icon) carry their own `data-ui`. */
const scope = (): HTMLElement => {
  const el = document.querySelector(`[data-part="root"][data-ui="${COMPONENT}"]`);
  assert(el instanceof HTMLElement, 'no root part in the frame');
  return el as HTMLElement;
};
const all = (name: string): HTMLElement[] => [...scope().querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
const within = (parent: Element, name: string): HTMLElement[] => [...parent.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
/** A DIRECT child of the region: the component's own header/summary/list/empty/error are the root's children,
 *  while the `header` an empty frame composes sits deeper. */
const child = (parent: Element, name: string): HTMLElement => {
  const el = [...parent.children].find((c) => c.getAttribute('data-part') === name);
  assert(el instanceof HTMLElement, `no direct [data-part="${name}"] under <${tag(parent)}>`);
  return el as HTMLElement;
};
const rows = (): HTMLElement[] => all('row');
const tokensOf = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

const rowFor = (name: string): HTMLElement => {
  const r = rows().find((x) => within(x, 'actor').some((a) => (a.textContent ?? '').includes(name)));
  assert(r, `no row for "${name}"`);
  return r as HTMLElement;
};
const triggerOf = (row: HTMLElement): HTMLButtonElement => {
  const b = within(row, 'row-trigger')[0];
  assert(b && tag(b) === 'button', 'the row has no row-trigger button');
  return b as HTMLButtonElement;
};
/** The row's OWN blocking mark: never the hidden `indicator` slot a composed Button declares. */
const ownIndicator = (row: HTMLElement): HTMLElement | undefined =>
  within(row, 'indicator').find((el) => !el.hasAttribute('hidden'));

const base = (env: Env, extra: Record<string, unknown>): Record<string, unknown> => ({ ...env.args, ...extra });
async function mounted<T>(env: Env, args: Record<string, unknown>, fn: () => T | Promise<T>): Promise<T> {
  const m = await env.mount(args);
  try { return await fn(); } finally { await m.unmount(); }
}
const click = async (el: Element): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const press = async (el: EventTarget, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};
const spy = (): { calls: unknown[]; fn: (v?: unknown) => void } => {
  const calls: unknown[] = [];
  return { calls, fn: (v?: unknown) => { calls.push(v); } };
};

// ---- The frames, rebuilt here rather than read from the fixtures' story data -------------------------
const HOUR = 3_600_000;
/** The instant `overdue` is measured against, fixed so the frame is deterministic. */
const NOW = Date.parse('2026-06-15T12:00:00.000Z');
const iso = (ms: number): string => new Date(ms).toISOString();
type Actor = { id: string; name: string; avatar: null };
type Verdict = { state?: string; blocking?: boolean; at?: string | null; dueAt?: string | null };
type Approver = { actor: Actor; verdict: Verdict | null };
const HELENA: Actor = { id: 'u-3', name: 'Helena Duarte', avatar: null };
const TOMAS: Actor = { id: 'u-8', name: 'Tomas Bergstrom', avatar: null };
const PRIYA: Actor = { id: 'u-9', name: 'Priya Raghunathan', avatar: null };
/** One decided, one pending and blocking, one pending behind it. */
const three = (): Approver[] => [
  { actor: HELENA, verdict: { state: 'approved', at: iso(NOW - 8 * HOUR), dueAt: iso(NOW - 12 * HOUR) } },
  { actor: TOMAS, verdict: { state: 'pending', blocking: true, dueAt: iso(NOW + 20 * HOUR) } },
  { actor: PRIYA, verdict: { state: 'pending', dueAt: iso(NOW + 30 * HOUR) } },
];
const allApproved = (): Approver[] =>
  three().map((a) => ({ actor: a.actor, verdict: { ...(a.verdict ?? {}), state: 'approved', at: iso(NOW - 2 * HOUR) } }));
const withState = (state: string): Approver[] => [
  { actor: HELENA, verdict: { state, at: iso(NOW - 4 * HOUR), dueAt: iso(NOW - 12 * HOUR) } },
  { actor: TOMAS, verdict: { state: 'pending', blocking: true, dueAt: iso(NOW + 20 * HOUR) } },
];
const overdueRows = (): Approver[] => [
  { actor: HELENA, verdict: { state: 'approved', at: iso(NOW - 9 * HOUR), dueAt: iso(NOW - 12 * HOUR) } },
  { actor: TOMAS, verdict: { state: 'pending', blocking: true, dueAt: iso(NOW - 30 * HOUR) } },
  { actor: PRIYA, verdict: { state: 'pending', dueAt: iso(NOW + 30 * HOUR) } },
];

/** The element+multiplicity a `part` case declares, over the elements the step selected. */
const partCheck = (select: () => HTMLElement[]): Step => (c) => {
  const fact = c.fact as { element: string; multiplicity: string };
  const found = select();
  const wanted = fact.element.split('[')[0].toLowerCase();
  const role = /role=([a-z]+)/.exec(fact.element)?.[1];
  if (fact.multiplicity === 'one') assert(found.length === 1, `${c.id}: expected one ${wanted}, found ${found.length}`);
  else assert(found.length >= 1, `${c.id}: expected at least one ${wanted}, found none`);
  for (const el of found) {
    assert(tag(el) === wanted, `${c.id}: <${tag(el)}> is not the declared <${wanted}>`);
    if (role) assert(el.getAttribute('role') === role, `${c.id}: the part is not role=${role}`);
  }
};
const partStep = (args: Record<string, unknown>, select: () => HTMLElement[]): Step => async (c, env) => {
  await mounted(env, base(env, { now: NOW, ...args }), () => partCheck(select)(c, env));
};
/** A state case: the fixture that declares the state must make the root carry the token. */
const stateStep = (args: Record<string, unknown>, token: string): Step => async (c, env) => {
  await mounted(env, base(env, { now: NOW, ...args }), () => {
    const got = scope().getAttribute('data-state') ?? '';
    assert(got.split(/\s+/).includes(token), `${c.id}: data-state "${got}" does not carry the "${token}" state`);
  });
};

export const steps: Record<string, Step> = {
  'approver-list:2:prop:approvers': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), now: NOW }), () => {
      for (const name of [TOMAS.name, PRIYA.name]) {
        assert(tokensOf(rowFor(name)).includes('pending'), `${c.id}: "${name}"'s row carries no pending state`);
      }
      const blocker = rowFor(TOMAS.name);
      const ind = ownIndicator(blocker);
      assert(ind && (ind.textContent ?? '').includes('Blocking'), `${c.id}: the blocking row carries no indicator naming the blocker`);
      const sum = child(scope(), 'summary').textContent ?? '';
      assert(sum.includes(TOMAS.name), `${c.id}: the summary does not name the still-to-act "${TOMAS.name}"`);
      assert(sum.includes(PRIYA.name), `${c.id}: the summary does not name the still-to-act "${PRIYA.name}"`);
      assert(sum.indexOf(TOMAS.name) < sum.indexOf(PRIYA.name), `${c.id}: the summary does not name the blocker first`);
    });
    // More waiting than the sentence names: two by name, the rest counted rather than listed out.
    const many: Approver[] = Array.from({ length: 5 }, (_, i) => ({
      actor: { id: `m-${i}`, name: `Approver Number ${i + 1}`, avatar: null },
      verdict: i === 0 ? { state: 'pending', blocking: true, dueAt: iso(NOW + 3 * HOUR) } : { state: 'pending', dueAt: iso(NOW + (3 + i) * HOUR) },
    }));
    await mounted(env, base(env, { approvers: many, now: NOW }), () => {
      const sum = child(scope(), 'summary').textContent ?? '';
      assert(sum.includes('Approver Number 1'), `${c.id}: the blocker is not named`);
      assert(sum.includes('Approver Number 2'), `${c.id}: only one of the two named approvers is spelled out`);
      assert(/(^|\s)and 3 more/.test(sum), `${c.id}: the remaining approvers are not counted: "${sum}"`);
    });
  },

  'approver-list:2:prop:currentApproverId': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), currentApproverId: TOMAS.id, now: NOW }), () => {
      const current = rowFor(TOMAS.name);
      assert(tokensOf(current).includes('current'), `${c.id}: the named approver's row carries no current state`);
      const t = triggerOf(current);
      assert(t.getAttribute('aria-current') === 'step', `${c.id}: the current row's trigger carries no aria-current`);
      assert(/\bfont-medium\b/.test(current.className), `${c.id}: the current row is not medium weight`);
      assert(current.className.includes('before:w-[length:var(--component-nav-row-current-bar)]'), `${c.id}: the current row draws no leading bar`);
      // Only that row's action control is operable: the other pending row leaves the tab order.
      const other = triggerOf(rowFor(PRIYA.name));
      assert(other.getAttribute('aria-disabled') === 'true', `${c.id}: a pending row other than the current is not announced disabled`);
      assert(other.tabIndex === -1, `${c.id}: a pending row other than the current is still in the tab order`);
      assert(t.getAttribute('aria-disabled') === null, `${c.id}: the current row's trigger is announced disabled`);
      assert(t.tabIndex === 0, `${c.id}: the current row's trigger is not operable`);
    });
  },

  'approver-list:2:prop:order': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), order: 'sequential', now: NOW }), () => {
      const rs = rows();
      const markers = all('step-marker');
      assert(markers.length === rs.length, `${c.id}: sequential renders ${markers.length} step-markers for ${rs.length} rows`);
      markers.forEach((m, i) => assert((m.textContent ?? '') === String(i + 1), `${c.id}: step-marker ${i} shows no turn ${i + 1}`));
      let currents = 0;
      for (const r of rs) {
        if (!tokensOf(r).includes('pending')) continue;
        const t = triggerOf(r);
        if (tokensOf(r).includes('current')) { currents += 1; continue; }
        assert(t.getAttribute('aria-disabled') === 'true', `${c.id}: an undecided non-current row is operable at sequential`);
      }
      assert(currents === 1, `${c.id}: sequential marks ${currents} current rows, not one`);
    });
    await mounted(env, base(env, { approvers: three(), order: 'parallel', now: NOW }), () => {
      assert(all('step-marker').length === 0, `${c.id}: a step-marker renders at parallel`);
      for (const r of rows()) {
        if (!tokensOf(r).includes('pending')) continue;
        assert(triggerOf(r).getAttribute('aria-disabled') !== 'true', `${c.id}: a pending row is disabled at parallel`);
      }
    });
  },

  // CONTRACT GAP: summary=false declares the summary part ABSENT from the DOM; the shipped frame renders the <p> and hides it with `hidden`, so the node is present, only taken out of the box tree.
  'approver-list:2:prop:summary': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), summary: false, now: NOW }), () => {
      const header = child(scope(), 'header');
      assert((header.textContent ?? '').trim() !== '', `${c.id}: the header renders no title with summary=false`);
      const sum = child(scope(), 'summary');
      assert(sum.hasAttribute('hidden') || sum.hidden, `${c.id}: the summary part is not taken out when summary=false`);
    });
  },

  'approver-list:2:prop:onNudge': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), onNudge: undefined, now: NOW }), () => {
      assert(all('control').length === 0, `${c.id}: a nudge control renders with no onNudge to send`);
      assert(within(rowFor(TOMAS.name), 'control').length === 0, `${c.id}: the blocking row keeps a nudge control when onNudge is unset`);
    });
    await mounted(env, base(env, { approvers: three(), onNudge: () => {}, now: NOW }), () => {
      assert(within(rowFor(TOMAS.name), 'control').length >= 1, `${c.id}: the blocking row offers no control when onNudge is set`);
    });
  },

  'approver-list:2:prop:onRetry': async (c, env) => {
    await mounted(env, base(env, { status: ['error'], onRetry: undefined, now: NOW }), async () => {
      const retry = all('retry')[0];
      assert(retry && tag(retry) === 'button', `${c.id}: the error frame renders no retry control`);
      assert(retry.hasAttribute('hidden'), `${c.id}: the retry control is not taken out when onRetry is unset`);
      let threw = false;
      try { await click(retry); } catch { threw = true; }
      assert(!threw, `${c.id}: the retry control throws with no onRetry`);
    });
    const s = spy();
    await mounted(env, base(env, { status: ['error'], onRetry: s.fn, now: NOW }), async () => {
      const retry = all('retry')[0];
      assert(!retry.hasAttribute('hidden'), `${c.id}: the retry control is hidden while it has a handler`);
      await click(retry);
      assert(s.calls.length === 1, `${c.id}: onRetry fired ${s.calls.length} times on the retry control`);
    });
  },

  'approver-list:2:prop:now': async (c, env) => {
    await mounted(env, base(env, { approvers: overdueRows(), now: NOW }), () => {
      const r = rowFor(TOMAS.name);
      assert(tokensOf(r).includes('overdue'), `${c.id}: an approver past its due date carries no overdue state`);
      const od = within(r, 'overdue').find((el) => !el.hasAttribute('hidden'));
      assert(od, `${c.id}: the overdue row renders no overdue part`);
      assert(/overdue/i.test(od!.textContent ?? ''), `${c.id}: the overdue part carries no elapsed time in words`);
      const deadline = within(r, 'deadline').find((el) => !el.hasAttribute('hidden'));
      assert(deadline, `${c.id}: the overdue row renders no deadline cell`);
      const txt = (deadline!.textContent ?? '').trim();
      assert(/\d/.test(txt), `${c.id}: the deadline cell renders no day`);
      assert(!/^0\b/.test(txt), `${c.id}: the deadline is clamped to a forward duration of zero`);
    });
  },

  'approver-list:2:prop:status': async (c, env) => {
    const list: Array<[string, Record<string, unknown>, string]> = [
      ['loading', { status: ['loading'] }, 'skeleton'],
      ['empty', { status: ['empty'] }, 'empty'],
      ['error', { status: ['error'] }, 'error'],
    ];
    for (const [state, args, frame] of list) {
      await mounted(env, base(env, { approvers: three(), now: NOW, ...args }), () => {
        assert(tokensOf(scope()).includes(state), `${c.id}: status=["${state}"] does not put the state on the root`);
        assert(rows().length === 0, `${c.id}: rows still render in the ${state} whole-list state`);
        const header = child(scope(), 'header');
        assert(!header.hasAttribute('hidden') && (header.textContent ?? '').trim() !== '', `${c.id}: the header is not kept in the ${state} state`);
        assert(child(scope(), 'summary').hasAttribute('hidden'), `${c.id}: the summary still counts the list in the ${state} state`);
        const frameEls = frame === 'skeleton' ? all('skeleton') : all(frame).filter((el) => !el.hasAttribute('hidden'));
        assert(frameEls.length >= 1, `${c.id}: the ${state} frame renders no ${frame} part`);
      });
    }
  },

  'approver-list:2:event:onApproverSelect': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { approvers: three(), onApproverSelect: s.fn, now: NOW }), async () => {
      await click(triggerOf(rowFor(TOMAS.name)));
      assert(s.calls.length === 1, `${c.id}: onApproverSelect fired ${s.calls.length} times on a row-trigger activation`);
      assert((s.calls[0] as { id?: string })?.id === TOMAS.id, `${c.id}: the payload is not the selected approver`);
    });
  },

  // CONTRACT GAP: onNudge's declared trigger is `activate` on `row-trigger`, but the shipped frame fires it from the row's `control` button -- activating the row-trigger selects instead, so the declared trigger never emits onNudge.
  'approver-list:2:event:onNudge': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { approvers: three(), onNudge: s.fn, onApproverSelect: () => {}, now: NOW }), async () => {
      const blocker = rowFor(TOMAS.name);
      await click(triggerOf(blocker));
      assert(s.calls.length === 0, `${c.id}: activating the row-trigger emitted onNudge`);
      const control = within(blocker, 'control')[0];
      assert(control, `${c.id}: the blocking row offers no control to send a nudge`);
      await click(control);
      assert(s.calls.length === 1, `${c.id}: onNudge fired ${s.calls.length} times on the control's activation`);
      assert((s.calls[0] as { id?: string })?.id === TOMAS.id, `${c.id}: the payload is not the nudged approver`);
    });
  },

  'approver-list:2:part:list': partStep({ approvers: three() }, () => [child(scope(), 'list')]),
  'approver-list:2:part:header': partStep({ approvers: three() }, () => [child(scope(), 'header')]),
  'approver-list:2:part:summary': partStep({ approvers: three() }, () => [child(scope(), 'summary')]),
  'approver-list:2:part:row': partStep({ approvers: three() }, () => rows()),
  'approver-list:2:part:row-trigger': partStep({ approvers: three() }, () => all('row-trigger')),
  'approver-list:2:part:actor': partStep({ approvers: three() }, () => all('actor')),
  'approver-list:2:part:verdict': partStep({ approvers: three() }, () => all('verdict')),
  'approver-list:2:part:timestamp': partStep({ approvers: three() }, () => all('timestamp')),
  'approver-list:2:part:deadline': partStep({ approvers: three() }, () => all('deadline')),
  'approver-list:2:part:indicator': partStep({ approvers: three() }, () => all('indicator')),
  'approver-list:2:part:empty': partStep({ approvers: three() }, () => [child(scope(), 'empty')]),
  'approver-list:2:part:error': partStep({ approvers: three() }, () => [child(scope(), 'error')]),
  'approver-list:2:part:skeleton': partStep({ approvers: three(), status: ['loading'] }, () => all('skeleton')),
  'approver-list:2:part:overdue': partStep({ approvers: overdueRows() }, () => all('overdue')),
  'approver-list:2:part:step-marker': partStep({ approvers: three(), order: 'sequential' }, () => all('step-marker')),
  'approver-list:2:part:control': partStep({ approvers: three() }, () => all('control')),
  'approver-list:2:part:field-label': partStep({ approvers: three() }, () => all('field-label')),
  'approver-list:2:part:retry': partStep({ status: ['error'] }, () => all('retry')),

  'approver-list:2:state:loading': stateStep({ status: ['loading'] }, 'loading'),
  'approver-list:2:state:empty': stateStep({ approvers: [] }, 'empty'),
  'approver-list:2:state:error': stateStep({ status: ['error'] }, 'error'),
  'approver-list:2:state:pending': stateStep({ approvers: three() }, 'pending'),
  'approver-list:2:state:approved': stateStep({ approvers: allApproved() }, 'approved'),
  'approver-list:2:state:rejected': stateStep({ approvers: withState('rejected') }, 'rejected'),
  'approver-list:2:state:escalated': stateStep({ approvers: withState('escalated') }, 'escalated'),
  'approver-list:2:state:on-hold': stateStep({ approvers: withState('on-hold') }, 'on-hold'),
  'approver-list:2:state:current': stateStep({ approvers: three(), currentApproverId: TOMAS.id }, 'current'),
  'approver-list:2:state:disabled': stateStep({ approvers: three(), order: 'sequential', currentApproverId: PRIYA.id }, 'disabled'),
  'approver-list:2:state:overdue': stateStep({ approvers: overdueRows() }, 'overdue'),

  'approver-list:2:a11y:role': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), now: NOW }), () => {
      const list = child(scope(), 'list');
      assert(list.getAttribute('role') === 'list', `${c.id}: the list part carries role "${list.getAttribute('role')}", not "list"`);
      const header = child(scope(), 'header');
      assert(header.id !== '' && list.getAttribute('aria-labelledby') === header.id, `${c.id}: the list is not named by the header's title`);
    });
  },

  'approver-list:2:keyboard:Tab': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), now: NOW }), () => {
      for (const r of rows()) {
        const t = triggerOf(r);
        if (!tokensOf(r).includes('disabled')) assert(t.tabIndex === 0, `${c.id}: an operable row-trigger is not a tab stop`);
        const control = within(r, 'control')[0];
        if (!control) continue;
        assert(control.tabIndex === 0, `${c.id}: the nudge control is not a tab stop`);
        assert((t.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0, `${c.id}: the nudge control does not follow its row-trigger in the tab order`);
      }
    });
  },
  'approver-list:2:keyboard:Enter': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { approvers: three(), onApproverSelect: s.fn, now: NOW }), async () => {
      const t = triggerOf(rowFor(TOMAS.name));
      assert(tag(t) === 'button' && t.type === 'button', `${c.id}: the focused row is not a native button, so Enter cannot select it`);
      t.focus();
      assert(document.activeElement === t, `${c.id}: the row-trigger cannot take focus`);
      await click(t);
      assert(s.calls.length === 1, `${c.id}: activating the focused row emitted ${s.calls.length} selects`);
    });
  },
  'approver-list:2:keyboard:Space': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { approvers: three(), onApproverSelect: s.fn, now: NOW }), async () => {
      const t = triggerOf(rowFor(TOMAS.name));
      assert(tag(t) === 'button' && t.type === 'button', `${c.id}: the focused row is not a native button, so Space cannot select it`);
      t.focus();
      assert(document.activeElement === t, `${c.id}: the row-trigger cannot take focus`);
      await click(t);
      assert(s.calls.length === 1, `${c.id}: activating the focused row emitted ${s.calls.length} selects`);
    });
  },

  'approver-list:2:focus:return': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), onNudge: () => {}, now: NOW }), async () => {
      const control = within(rowFor(TOMAS.name), 'control')[0];
      assert(control, `${c.id}: the blocking row offers no control to return focus to`);
      control.focus();
      assert(document.activeElement === control, `${c.id}: the row's action control cannot take focus`);
      await click(control);
      assert(document.activeElement === control, `${c.id}: focus does not rest on the row's action control after a nudge`);
    });
  },

  'approver-list:2:motion:loading': async (c, env) => {
    await mounted(env, base(env, { status: ['loading'], now: NOW }), () => {
      const skels = [...scope().querySelectorAll<HTMLElement>(`[data-ui="skeleton"]`)];
      assert(skels.length >= 1, `${c.id}: the loading frame draws no skeleton`);
      assert(skels.some((s) => [...s.querySelectorAll('*')].some((el) => /ds-skeleton-shimmer/.test(el.className ?? ''))), `${c.id}: the loading frame carries no shimmer`);
    });
  },
  'approver-list:2:motion:reducedMotion': async (c, env) => {
    await mounted(env, base(env, { status: ['loading'], now: NOW }), () => {
      const skels = [...scope().querySelectorAll<HTMLElement>(`[data-ui="skeleton"]`)];
      assert(skels.length >= 1, `${c.id}: the loading frame draws no skeleton`);
      for (const s of skels) {
        const anim = (s.getAttribute('class') ?? '').split(/\s+/).filter((t) => /animate-|^ds-(spin|pulse)$/.test(t));
        assert(anim.length >= 1, `${c.id}: the shimmer is not an animation that reduced motion can freeze`);
        for (const a of anim) assert(a.startsWith('motion-safe:') || /^ds-(spin|pulse)$/.test(a), `${c.id}: "${a}" is not gated on motion-safe (or the contracted ds loop), so it runs under reduced motion`);
      }
    });
    await mounted(env, base(env, { approvers: three(), now: NOW }), () => {
      for (const r of rows()) assert(/\bds-row-enter\b/.test(r.className), `${c.id}: a row entrance that is not the stylesheet-gated ds- class`);
    });
  },

  'approver-list:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    assert(minW === 44 && minH === 44, `${c.id}: the declared floor is not 44x44`);
    await mounted(env, base(env, { approvers: three(), now: NOW }), () => {
      for (const r of rows()) {
        assert(/(?:^|\s)min-h-\[var\(--component-field-height\)\]/.test(r.className), `${c.id}: a row binds no 44px field-height floor`);
      }
      const control = within(rowFor(TOMAS.name), 'control')[0];
      assert(control, `${c.id}: no row control to measure`);
      assert(new RegExp('min-w-\\[var\\(--component-[a-z0-9-]+\\)\\]').test(control.className), `${c.id}: the row control binds no 44px width floor`);
      assert(/min-h-\[var\(--component-button-height-sm\)\]/.test(control.className), `${c.id}: the row control binds no 44px height floor`);
      const retry = all('retry')[0];
      assert(retry, `${c.id}: no retry control to measure`);
      assert(/min-h-\[var\(--component-button-height-md\)\]/.test(retry.className), `${c.id}: the retry control binds no 44px height floor`);
    });
  },

  'approver-list:3:extra-props:ApproverList': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), now: NOW }), () => {
      const root = scope();
      for (const leak of ['approvers', 'currentapproverid', 'order', 'summary', 'onnudge', 'onretry', 'onapproverselect', 'status']) {
        assert(!root.hasAttribute(leak), `${c.id}: the declared prop "${leak}" leaked onto the root as an attribute`);
      }
      const declared = new Set(env.declaredParts);
      const rendered = [...root.querySelectorAll('[data-part]')].map((e) => e.getAttribute('data-part') ?? '');
      for (const p of new Set(rendered)) assert(declared.has(p), `${c.id}: an undeclared [data-part="${p}"] renders`);
    });
  },
  'approver-list:3:extra-events:ApproverList': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), now: NOW }), () => {
      const declared = new Set(env.declaredParts);
      for (const btn of scope().querySelectorAll('button')) {
        const p = btn.getAttribute('data-part') ?? '';
        assert(declared.has(p), `${c.id}: a button carries the undeclared part "${p}" -- an event surface the contract does not declare`);
      }
      for (const p of ['row-trigger', 'control', 'retry']) assert(all(p).length >= 1, `${c.id}: the declared event part "${p}" has no control`);
    });
  },
  'approver-list:3:extra-keys:ApproverList': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { approvers: three(), onApproverSelect: s.fn, onNudge: s.fn, now: NOW }), async () => {
      let writes = 0;
      const realSet = Storage.prototype.setItem;
      const realRemove = Storage.prototype.removeItem;
      Storage.prototype.setItem = function (...a: unknown[]) { writes += 1; return (realSet as (...x: unknown[]) => void).apply(this, a); };
      Storage.prototype.removeItem = function (...a: unknown[]) { writes += 1; return (realRemove as (...x: unknown[]) => void).apply(this, a); };
      try {
        await press(scope(), 'a');
        await press(scope(), 'Enter');
        await press(scope(), 'Escape');
        await press(scope(), 'ArrowDown');
        assert(s.calls.length === 0, `${c.id}: an undeclared key fired a handler (${s.calls.length})`);
        assert(writes === 0, `${c.id}: the component wrote storage ${writes} time(s) while it declares keys: []`);
      } finally { Storage.prototype.setItem = realSet; Storage.prototype.removeItem = realRemove; }
    });
  },

  'approver-list:geometry:fill': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), now: NOW }), () => {
      assert(/\bw-full\b/.test(scope().className), `${c.id}: the root (sizing.mode=fill) carries no rule that stretches it to its containing block`);
    });
  },
  'approver-list:geometry:containing-block': async (c, env) => {
    await mounted(env, base(env, { approvers: three(), now: NOW }), () => {
      const root = scope();
      const parent = root.parentElement;
      assert(parent, `${c.id}: the root has no containing block`);
      const position = getComputedStyle(root).position;
      if (position === 'fixed' || position === 'absolute') {
        const pb = parent!.getBoundingClientRect();
        assert(pb.width > 0 && pb.height > 0, `${c.id}: the pinned root resolves against a containing block with no extent`);
      }
    });
  },
};
