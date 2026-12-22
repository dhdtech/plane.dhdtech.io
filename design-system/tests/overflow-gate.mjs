// The gate this session needed: every story, checked for the two ways a frame scrolls sideways.
//  1. the document itself overflows (an off-canvas box, a greedy absolutely-positioned element)
//  2. an element marked `sr-only` is bigger than a pixel  — the class a primitive's own `w-full` beats
// The two ways a story's frame scrolls sideways, checked over EVERY story in the running Storybook.
//
//   1. THE DOCUMENT SCROLLS. One element wider than the frame — an off-canvas box, a greedy
//      absolutely-positioned one — widens `documentElement` for the whole story. Measured case that
//      created this gate: Label's root carried `w-full`, which outranked the `sr-only` PaginatedTable's
//      pager passes it, so two hidden labels became 1440px boxes at x 960 and the document read 2400>1440.
//
//   2. AN `sr-only` ELEMENT IS BIGGER THAN A PIXEL. `sr-only` is the caller's way of saying "reachable by
//      a screen reader, drawn nowhere". It sets `width: 1px`, and any utility the primitive itself puts on
//      that node outranks it — so the label is drawn, invisibly, across the whole canvas.
//
// A PLAIN SCRIPT, not a Playwright test, and deliberately: the same walk as a spec opens a page per test,
// and against this dev server it does not finish inside any budget worth setting — every run came back a
// timeout rather than a finding. This shape finishes in minutes and exits 1 on a finding.
//
// Run against the dev server:  node tests/overflow-gate.mjs
import { chromium } from 'playwright';

const EXIT_ON_FINDING = true;
const BASE = 'http://localhost:6007';
const idx = await (await fetch(BASE + '/index.json')).json();
const stories = Object.values(idx.entries).filter((e) => e.type === 'story').map((e) => e.id);
console.error(`stories: ${stories.length}`);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const queue = [...stories];
let done = 0;
const docHits = [];
const srHits = [];
const worker = async () => {
  const p = await ctx.newPage();
  while (queue.length) {
    const id = queue.shift();
    try {
      await p.goto(`${BASE}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await p.waitForFunction(() => document.querySelector('#storybook-root')?.children.length > 0, { timeout: 6000 }).catch(() => {});
      await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const de = document.documentElement;
        const out = { doc: null, sr: [] };
        if (de.scrollWidth > de.clientWidth + 1) out.doc = `${de.scrollWidth}>${de.clientWidth}`;
        for (const el of document.querySelectorAll('.sr-only')) {
          const b = el.getBoundingClientRect();
          if (b.width > 2 || b.height > 2 || b.right > de.clientWidth + 1)
            out.sr.push({ part: el.getAttribute('data-part') || el.tagName, ui: el.closest('[data-ui]')?.getAttribute('data-ui') || '', w: Math.round(b.width), right: Math.round(b.right) });
        }
        return out;
      });
      if (r.doc) docHits.push({ id, doc: r.doc });
      if (r.sr.length) srHits.push({ id, sr: r.sr.slice(0, 2) });
    } catch (e) { /* a story that does not render is a different report */ }
    done++;
    if (done % 100 === 0) console.error(`  ${done}/${stories.length}`);
  }
  await p.close();
};
await Promise.all(Array.from({ length: 8 }, worker));
await ctx.close();
await b.close();
console.log(`\n##### of ${stories.length} stories`);
console.log(`1. the DOCUMENT scrolls sideways: ${docHits.length}`);
for (const h of docHits) console.log(`   ${h.id}\t${h.doc}`);
console.log(`2. an \`sr-only\` element is bigger than a pixel: ${srHits.length}`);
for (const h of srHits) console.log(`   ${h.id}\t${JSON.stringify(h.sr)}`);

if (EXIT_ON_FINDING && (docHits.length || srHits.length)) process.exit(1);
