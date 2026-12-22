// Generated from contract.json by the story generator. Never edit: data goes in the .fixtures file, plays in the .plays file,
// any other story in the .more.stories file (same title, no autodocs tag).
import { expect } from 'storybook/test';
import { motionSettled, ownPart } from '../core/_kit/visual';
import { PagesShell } from '../index';
import { stateArgs, optionalArgs } from './PagesShell.fixtures';
import { plays } from './PagesShell.plays';

const PARTS = ["root","status-badges","offline","syncing","pages-list","header","list-title","filter-tabs","order-tabs","editor","editor-header","page-logo","access","toolbar","limit-banner","save-error","editor-body","pane","outline-section","outline-list","info-section","info-body","assets-section","asset-list","versions-section","version-list","export-modal"];
const TOUCH = [{"width":320,"height":568,"isMobile":true,"hasTouch":true,"deviceScaleFactor":2},{"width":375,"height":568,"isMobile":true,"hasTouch":true,"deviceScaleFactor":2},{"width":390,"height":568,"isMobile":true,"hasTouch":true,"deviceScaleFactor":2},{"width":320,"height":568,"isMobile":true,"hasTouch":true,"deviceScaleFactor":2,"rootFontSize":"150%"}];
type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const partsPlay = async ({ canvasElement }: Ctx) => {
  // Scoped to THIS component's own root, never the whole canvas: a composed primitive the component
  // renders carries its own [data-ui] and can hold a part under the same `data-part` name, so an
  // unscoped lookup is satisfied by the primitive's node and would still pass even if the component's
  // own part were deleted. ownPart reads the part whose nearest [data-ui] is this component; a part the
  // component renders as a SIBLING of its data-ui root (empty/error/skeleton) is outside its scope and
  // falls back to the plain lookup.
  const root = canvasElement.querySelector(`[data-ui="pages-shell"]`) as HTMLElement | null;
  for (const p of PARTS) {
    const found = p === 'root' ? root : (ownPart(root ?? canvasElement, p, 'pages-shell') ?? canvasElement.querySelector(`[data-part="${p}"]`));
    await expect(found, p).not.toBeNull();
  }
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
const GEOMETRY: { kind: string; a: string; b?: string }[] = [{"kind":"fill","a":"root"},{"kind":"containing-block","a":"root"}];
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
const STORY_NAMES = ["Default","Loading","Error","Disabled","Offline","Syncing","Geometry","WithCreatePage","WithoutCreatePage","WithFavorite","WithoutFavorite","WithCopyLink","WithoutCopyLink","WithExportOpen","WithoutExportOpen","WithSaveRetry","WithoutSaveRetry","WithRestore","WithoutRestore","WithExportClose","WithoutExportClose","WithExportRetry","WithoutExportRetry","WithExportStart","WithoutExportStart"];
const run = (name: string, extra?: (ctx: Ctx) => Promise<void>) => async (ctx: Ctx) => { if (extra) await extra(ctx); await statePlay(ctx); const play = plays[name]; if (!play) throw new globalThis.Error(`no play for the ${name} story: key it in the .plays file -- one of ${STORY_NAMES.join(", ")}`); await play(ctx); if (extra) await extra(ctx); await statePlay(ctx); };

const meta = {
  title: 'Plane inventory gaps/PagesShell',
  component: PagesShell,
  tags: ['autodocs'],
  parameters: { ds: { id: 'pages-shell', touch: TOUCH, stress: {} } },
};
export default meta;

export const Default = { args: { ...stateArgs.default }, parameters: { layout: 'padded' }, play: run('Default', partsPlay) };
export const Loading = { args: { ...stateArgs.default, ...stateArgs['loading'] }, parameters: { layout: 'padded', ds: { state: 'loading' } }, play: run('Loading') };
export const Error = { args: { ...stateArgs.default, ...stateArgs['error'] }, parameters: { layout: 'padded', ds: { state: 'error' } }, play: run('Error') };
export const Disabled = { args: { ...stateArgs.default, ...stateArgs['disabled'] }, parameters: { layout: 'padded', ds: { state: 'disabled' } }, play: run('Disabled') };
export const Offline = { args: { ...stateArgs.default, ...stateArgs['offline'] }, parameters: { layout: 'padded', ds: { state: 'offline' } }, play: run('Offline') };
export const Syncing = { args: { ...stateArgs.default, ...stateArgs['syncing'] }, parameters: { layout: 'padded', ds: { state: 'syncing' } }, play: run('Syncing') };
export const Geometry = { args: { ...stateArgs.default }, parameters: { layout: 'padded' }, play: run('Geometry', geometryPlay) };
export const WithCreatePage = { args: { ...stateArgs.default, ...optionalArgs['create-page']?.with }, parameters: { layout: 'padded', ds: { optional: 'create-page', present: true } }, play: run('WithCreatePage') };
export const WithoutCreatePage = { args: { ...stateArgs.default, ...optionalArgs['create-page']?.without }, parameters: { layout: 'padded', ds: { optional: 'create-page', present: false } }, play: run('WithoutCreatePage') };
export const WithFavorite = { args: { ...stateArgs.default, ...optionalArgs['favorite']?.with }, parameters: { layout: 'padded', ds: { optional: 'favorite', present: true } }, play: run('WithFavorite') };
export const WithoutFavorite = { args: { ...stateArgs.default, ...optionalArgs['favorite']?.without }, parameters: { layout: 'padded', ds: { optional: 'favorite', present: false } }, play: run('WithoutFavorite') };
export const WithCopyLink = { args: { ...stateArgs.default, ...optionalArgs['copy-link']?.with }, parameters: { layout: 'padded', ds: { optional: 'copy-link', present: true } }, play: run('WithCopyLink') };
export const WithoutCopyLink = { args: { ...stateArgs.default, ...optionalArgs['copy-link']?.without }, parameters: { layout: 'padded', ds: { optional: 'copy-link', present: false } }, play: run('WithoutCopyLink') };
export const WithExportOpen = { args: { ...stateArgs.default, ...optionalArgs['export-open']?.with }, parameters: { layout: 'padded', ds: { optional: 'export-open', present: true } }, play: run('WithExportOpen') };
export const WithoutExportOpen = { args: { ...stateArgs.default, ...optionalArgs['export-open']?.without }, parameters: { layout: 'padded', ds: { optional: 'export-open', present: false } }, play: run('WithoutExportOpen') };
export const WithSaveRetry = { args: { ...stateArgs.default, ...optionalArgs['save-retry']?.with }, parameters: { layout: 'padded', ds: { optional: 'save-retry', present: true } }, play: run('WithSaveRetry') };
export const WithoutSaveRetry = { args: { ...stateArgs.default, ...optionalArgs['save-retry']?.without }, parameters: { layout: 'padded', ds: { optional: 'save-retry', present: false } }, play: run('WithoutSaveRetry') };
export const WithRestore = { args: { ...stateArgs.default, ...optionalArgs['restore']?.with }, parameters: { layout: 'padded', ds: { optional: 'restore', present: true } }, play: run('WithRestore') };
export const WithoutRestore = { args: { ...stateArgs.default, ...optionalArgs['restore']?.without }, parameters: { layout: 'padded', ds: { optional: 'restore', present: false } }, play: run('WithoutRestore') };
export const WithExportClose = { args: { ...stateArgs.default, ...optionalArgs['export-close']?.with }, parameters: { layout: 'padded', ds: { optional: 'export-close', present: true } }, play: run('WithExportClose') };
export const WithoutExportClose = { args: { ...stateArgs.default, ...optionalArgs['export-close']?.without }, parameters: { layout: 'padded', ds: { optional: 'export-close', present: false } }, play: run('WithoutExportClose') };
export const WithExportRetry = { args: { ...stateArgs.default, ...optionalArgs['export-retry']?.with }, parameters: { layout: 'padded', ds: { optional: 'export-retry', present: true } }, play: run('WithExportRetry') };
export const WithoutExportRetry = { args: { ...stateArgs.default, ...optionalArgs['export-retry']?.without }, parameters: { layout: 'padded', ds: { optional: 'export-retry', present: false } }, play: run('WithoutExportRetry') };
export const WithExportStart = { args: { ...stateArgs.default, ...optionalArgs['export-start']?.with }, parameters: { layout: 'padded', ds: { optional: 'export-start', present: true } }, play: run('WithExportStart') };
export const WithoutExportStart = { args: { ...stateArgs.default, ...optionalArgs['export-start']?.without }, parameters: { layout: 'padded', ds: { optional: 'export-start', present: false } }, play: run('WithoutExportStart') };
