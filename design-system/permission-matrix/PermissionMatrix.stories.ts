// Generated from contract.json by the story generator. Never edit: data goes in the .fixtures file, plays in the .plays file,
// any other story in the .more.stories file (same title, no autodocs tag).
import { expect } from 'storybook/test';
import { motionSettled, ownPart } from '../core/_kit/visual';
import { PermissionMatrix } from '../index';
import { stateArgs, apiBase } from './PermissionMatrix.fixtures';
import { plays } from './PermissionMatrix.plays';
import * as fixture from './PermissionMatrix.fixtures';
import { http, HttpResponse } from 'msw';

const PARTS = ["root","header","footer","empty","error"];
const TOUCH = [{"width":320,"height":568,"isMobile":true,"hasTouch":true,"deviceScaleFactor":2},{"width":375,"height":568,"isMobile":true,"hasTouch":true,"deviceScaleFactor":2},{"width":390,"height":568,"isMobile":true,"hasTouch":true,"deviceScaleFactor":2},{"width":320,"height":568,"isMobile":true,"hasTouch":true,"deviceScaleFactor":2,"rootFontSize":"150%"}];
type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const partsPlay = async ({ canvasElement }: Ctx) => {
  // Scoped to THIS component's own root, never the whole canvas: a composed primitive the component
  // renders carries its own [data-ui] and can hold a part under the same `data-part` name, so an
  // unscoped lookup is satisfied by the primitive's node and would still pass even if the component's
  // own part were deleted. ownPart reads the part whose nearest [data-ui] is this component; a part the
  // component renders as a SIBLING of its data-ui root (empty/error/skeleton) is outside its scope and
  // falls back to the plain lookup.
  const root = canvasElement.querySelector(`[data-ui="permission-matrix"]`) as HTMLElement | null;
  for (const p of PARTS) {
    const found = p === 'root' ? root : (ownPart(root ?? canvasElement, p, 'permission-matrix') ?? canvasElement.querySelector(`[data-part="${p}"]`));
    await expect(found, p).not.toBeNull();
  }
  const doc = canvasElement.ownerDocument;
  // The frame may not BE the component's own failure frame. A fixture that registers no handler for
  // this frame leaves the request unanswered, and the component paints its error state -- while every
  // assertion above passes over it, because the `error` part EXISTS in the frame either way and the
  // loop asks only that it exists. MEASURED on the delivered library: with the fixture's data source
  // pointed at a path MSW has no handler for, the table renders "Could not load the rows." with 0 rows
  // and this play reports PASS; the sweep's own console watcher sees it only as an MSW log line.
  // `error` is a state THIS contract declares, so its carrier is the `[data-state~="error"]` the story
  // layer already reads, and no frame but the `Error` story may carry it. It is asserted here, on the
  // one story every data-driven component renders, so it runs wherever the parts are checked.
  // Settle first: a fixture whose handler never answers reaches the failure frame one rejection after
  // the story mounts, so a single read races the request and passes. `loading` is a state this contract
  // declares; where the frame carries it, wait for it to clear, and never longer than the budget.
  for (let i = 0; i < 40 && doc.querySelector('[data-state~="loading"]'); i += 1) {
    await new Promise((r) => setTimeout(r, 25));
  }
  await expect(doc.querySelector('[data-state~="error"]'), 'the frame is the failure state this fixture never answered into: no handler answered for it').toBeNull();
};
const STATES: string[] = ["open","closed","expanded","collapsed","selected","active","current","disabled","loading","error","invalid","checked","mixed","sorted-asc","sorted-desc","filtered","empty","contains-current","locked-closed","locked-open","draft","pending","approved","rejected","escalated","on-hold","breached","at-risk","overdue","resolved","queued","running","failed","skipped","succeeded","partial","committed","dirty","added","removed","changed","unchanged","unread","mentioned","summarized","read-only","saving","conflicted","collapsed-lane","stale","paused","static-frame","fallback","incomplete","focused","searching","loading-more","end","sheet","pressed","pinned","fullscreen","drop-target","settling","multiple","success","returned","denied","configured","unconfigured","unavailable","restricted","tour-active","locked","paywall","offline","syncing","read","snoozed","archived","complete","mention","saved","accepted","declined","no-results","optimistic","public","embed","inbox","cleared","awaiting-sync","connecting","disconnected","dragging","editing","ready","reconnecting","synced","uploading","uploaded","duplicating","applied","connected","exporting","submitting","current-month","month","outside-month","today","week"];
const NO_STATE: string[] = [];
/** The terminal state the story's OWN ARGS declare (contract-reference.md 3): an arg naming a state in
 *  `statesVocabulary` requires its carrier to be attached while the arg is truthy and detached while it is
 *  falsy. Derived from the args, NEVER from the `ds` tag -- `Default` and `Geometry` carry no tag at all,
 *  and Drawer's measured defect is `Default` with `open: true`. `NO_STATE` is the one exemption: a state
 *  the resting frame already is is not asserted, because the story that would assert it is not emitted. */
const statePlay = async ({ canvasElement, args }: Ctx) => {
  const doc = canvasElement.ownerDocument;
  // The component's OWN state vocabulary lives on its root part. A composed primitive the component
  // renders carries a `data-state` of its own -- a disabled child control is NOT the component's own
  // `disabled` state -- so the scan reads the root's own attribute, never any node in the document.
  // A document-wide scan asserts the ABSENCE of the state anywhere in the frame, which a nested
  // primitive that is disabled at rest trips even though the component itself is not disabled.
  const root = doc.querySelector('[data-part="root"]');
  for (const [k, v] of Object.entries(args ?? {})) {
    if (!STATES.includes(k) || NO_STATE.includes(k)) continue;
    const carrier = root?.matches(`[data-state~="${k}"]`) ? root : null;
    if (v) await expect(carrier, `[data-state~="${k}"] while ${k} is ${String(v)}`).not.toBeNull();
    else await expect(carrier, `[data-state~="${k}"] while ${k} is ${String(v)}`).toBeNull();
  }
};
const GEOMETRY: { kind: string; a: string; b?: string }[] = [{"kind":"inset","a":"header","b":"footer"},{"kind":"fill","a":"root"},{"kind":"containing-block","a":"root"}];
/** 6.4: the computed values BETWEEN the two elements that must agree -- never a literal (it drifts), never
 *  the element against itself (it always passes). Derived from contract.json; the author adds nothing here. */
const geometryPlay = async ({ canvasElement }: Ctx) => {
  const doc = canvasElement.ownerDocument;
  // The ambient `ds-*` layer animates opacity and transform on mount, so a box read here is the
  // transformed box, not the layout (a header mid-entrance reads a 12px inset against its body, and
  // the fill check reads a root 1111px wide against a 2px band). Measure the frame at REST.
  await motionSettled({ canvasElement });
  const host = doc.querySelector('#storybook-root') ?? doc.body;
  const at = (n: string) => doc.querySelector(`[data-part="${n}"]`) as HTMLElement | null;
  const part = (n: string): HTMLElement => {
    const e = at(n);
    expect(e, `the ${n} part is not in the frame`).not.toBeNull();
    return e as HTMLElement;
  };
  const box = (e: Element) => e.getBoundingClientRect();
  const css = (e: Element) => doc.defaultView!.getComputedStyle(e);
  const root = part('root');
  for (const g of GEOMETRY) {
    const a = part(g.a);
    if (g.kind === 'inset') {
      // A header inset of 0 where its body has 24 is invisible to every role assertion.
      expect(Math.abs(box(a).left - box(part(g.b!)).left), `the ${g.a} inset against its ${g.b}`).toBeLessThanOrEqual(1);
    }
    if (g.kind === 'band') {
      // A tfoot whose rows omit the leading column of the header stops one column to the start:
      // measured, its cells end 276.6 px short of the table (915.3 against 1191.9) and its total-label
      // sits at x 518.6 -- a shift no role, text or label assertion can see.
      const band = part(g.a), head = part(g.b!);
      const cells = (e: HTMLElement) => Array.from(e.querySelectorAll('th, td')).map((x) => box(x));
      const hc = cells(head), fc = cells(band);
      expect(hc.length > 0 && fc.length > 0, `the ${g.a} and ${g.b} bands carry cells`).toBe(true);
      const edge = (b: DOMRect[]) => Math.max(...b.map((x) => x.right));
      expect(Math.abs(edge(fc) - edge(hc)), `the ${g.a} band reaches the edge the ${g.b} reaches`).toBeLessThanOrEqual(1);
      expect(Math.abs(fc[0].left - hc[0].left), `the ${g.a} band starts where the ${g.b} starts`).toBeLessThanOrEqual(1);
    }
    if (g.kind === 'glyph') {
      // A 24px glyph in a 14px slot overflows the slot it is drawn in.
      const own = a.tagName.toLowerCase() === 'svg';
      const slot = own ? (a.parentElement as HTMLElement) : a;
      const glyph = own ? a : a.querySelector('svg');
      expect(glyph, `the ${g.a} slot holds a glyph`).not.toBeNull();
      const gb = box(glyph as Element), sb = box(slot);
      expect(gb.width * gb.height, `the ${g.a} glyph is drawn`).toBeGreaterThan(0);
      expect(gb.width, `the ${g.a} glyph fits its slot`).toBeLessThanOrEqual(sb.width + 1);
      expect(gb.height, `the ${g.a} glyph fits its slot`).toBeLessThanOrEqual(sb.height + 1);
    }
    if (g.kind === 'scroll') {
      // A container five pixels taller than its own box clips without ever failing a text assertion.
      expect(a.scrollHeight - a.clientHeight, `the ${g.a} scrolls inside its own box`).toBeLessThanOrEqual(1);
    }
    if (g.kind === 'fill') {
      // The room the story is given is the host's content box -- the read sweep-harness/sizing-check.ts makes.
      const cs = css(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - box(root).width, `the ${g.a} fills the room it is given`).toBeLessThanOrEqual(2);
    }
    if (g.kind === 'containing-block') {
      // A pinned root resolves against its wrapper. A wrapper holding no in-flow child collapses to 0x0,
      // and the layer it should anchor lands off-canvas while every role assertion still passes.
      const parent = root.parentElement;
      const pb = parent ? box(parent) : null;
      if (['fixed', 'absolute'].includes(css(root).position)) {
        expect((pb?.width ?? 0) * (pb?.height ?? 0), `the ${g.a} containing block has extent`).toBeGreaterThan(0);
      }
    }
  }
};
/** The story names this file emits -- the keys the .plays file must carry. A missing key fails the render. */
const STORY_NAMES = ["Default","Loading","Empty","Error","Checked","Mixed","Dirty","Saving","Committed","Conflicted","Added","Removed","Changed","Unchanged","ReadOnly","Disabled","Selected","Geometry"];
const run = (name: string, extra?: (ctx: Ctx) => Promise<void>) => async (ctx: Ctx) => { if (extra) await extra(ctx); await statePlay(ctx); const play = plays[name]; if (!play) throw new globalThis.Error(`no play for the ${name} story: key it in the .plays file -- one of ${STORY_NAMES.join(", ")}`); await play(ctx); if (extra) await extra(ctx); await statePlay(ctx); };
const errorHandlers = [http.all(`${apiBase}/*`, () => new HttpResponse(null, { status: 500 }))];
type HandlerSet = unknown[];
const FX = fixture as unknown as { handlers?: Record<string, HandlerSet> };
const SH: Record<string, unknown> = {};
const setOf = (v: unknown): HandlerSet => (typeof v === 'function' ? (v as () => HandlerSet)() : Array.isArray(v) ? v : []);
/** One frame's handlers: the fixture's own set, else the run's shared fixtures the frame is named for. */
const mswFor = (frame: string): HandlerSet => {
  const own = setOf(FX.handlers?.[frame] ?? (frame === 'data' ? SH.handlers : SH[frame + 'Handlers']));
  return own.length || frame !== 'error' ? own : errorHandlers;
};

const meta = {
  title: 'Data Grids/PermissionMatrix',
  component: PermissionMatrix,
  tags: ['autodocs'],
  parameters: { ds: { id: 'permission-matrix', touch: TOUCH, stress: {"role":["long-text","emoji","diacritics","rtl"],"resources":["empty","one","many","long-text","emoji","diacritics","rtl"],"permissions":["empty","one","many","long-text","emoji","diacritics","rtl"],"grants":["empty","one","many","long-text","emoji","diacritics","rtl"]} } },
};
export default meta;

export const Default = { args: { ...stateArgs.default }, parameters: { layout: 'padded', msw: { handlers: mswFor('data') } }, play: run('Default', partsPlay) };
export const Loading = { args: { ...stateArgs.default, ...stateArgs['loading'] }, parameters: { layout: 'padded', ds: { state: 'loading' }, msw: { handlers: mswFor('loading') } }, play: run('Loading') };
export const Empty = { args: { ...stateArgs.default, ...stateArgs['empty'] }, parameters: { layout: 'padded', ds: { state: 'empty' }, msw: { handlers: mswFor('empty') } }, play: run('Empty') };
export const Error = { args: { ...stateArgs.default, ...stateArgs['error'] }, parameters: { layout: 'padded', ds: { state: 'error' }, msw: { handlers: mswFor('error') } }, play: run('Error') };
export const Checked = { args: { ...stateArgs.default, ...stateArgs['checked'] }, parameters: { layout: 'padded', ds: { state: 'checked' }, msw: { handlers: mswFor('data') } }, play: run('Checked') };
export const Mixed = { args: { ...stateArgs.default, ...stateArgs['mixed'] }, parameters: { layout: 'padded', ds: { state: 'mixed' }, msw: { handlers: mswFor('data') } }, play: run('Mixed') };
export const Dirty = { args: { ...stateArgs.default, ...stateArgs['dirty'] }, parameters: { layout: 'padded', ds: { state: 'dirty' }, msw: { handlers: mswFor('data') } }, play: run('Dirty') };
export const Saving = { args: { ...stateArgs.default, ...stateArgs['saving'] }, parameters: { layout: 'padded', ds: { state: 'saving' }, msw: { handlers: mswFor('data') } }, play: run('Saving') };
export const Committed = { args: { ...stateArgs.default, ...stateArgs['committed'] }, parameters: { layout: 'padded', ds: { state: 'committed' }, msw: { handlers: mswFor('data') } }, play: run('Committed') };
export const Conflicted = { args: { ...stateArgs.default, ...stateArgs['conflicted'] }, parameters: { layout: 'padded', ds: { state: 'conflicted' }, msw: { handlers: mswFor('data') } }, play: run('Conflicted') };
export const Added = { args: { ...stateArgs.default, ...stateArgs['added'] }, parameters: { layout: 'padded', ds: { state: 'added' }, msw: { handlers: mswFor('data') } }, play: run('Added') };
export const Removed = { args: { ...stateArgs.default, ...stateArgs['removed'] }, parameters: { layout: 'padded', ds: { state: 'removed' }, msw: { handlers: mswFor('data') } }, play: run('Removed') };
export const Changed = { args: { ...stateArgs.default, ...stateArgs['changed'] }, parameters: { layout: 'padded', ds: { state: 'changed' }, msw: { handlers: mswFor('data') } }, play: run('Changed') };
export const Unchanged = { args: { ...stateArgs.default, ...stateArgs['unchanged'] }, parameters: { layout: 'padded', ds: { state: 'unchanged' }, msw: { handlers: mswFor('data') } }, play: run('Unchanged') };
export const ReadOnly = { args: { ...stateArgs.default, ...stateArgs['read-only'] }, parameters: { layout: 'padded', ds: { state: 'read-only' }, msw: { handlers: mswFor('data') } }, play: run('ReadOnly') };
export const Disabled = { args: { ...stateArgs.default, ...stateArgs['disabled'] }, parameters: { layout: 'padded', ds: { state: 'disabled' }, msw: { handlers: mswFor('data') } }, play: run('Disabled') };
export const Selected = { args: { ...stateArgs.default, ...stateArgs['selected'] }, parameters: { layout: 'padded', ds: { state: 'selected' }, msw: { handlers: mswFor('data') } }, play: run('Selected') };
export const Geometry = { args: { ...stateArgs.default }, parameters: { layout: 'padded', msw: { handlers: mswFor('data') } }, play: run('Geometry', geometryPlay) };
