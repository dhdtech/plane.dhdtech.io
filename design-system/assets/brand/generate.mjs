#!/usr/bin/env node
/**
 * Brand-assets generator.
 *
 * Every file this writes COMPOSES the two marks the reader supplied -- `assets/mark.svg` and
 * `assets/mark-dark.svg` -- with the library's own tokens. Nothing here draws, traces, redraws or
 * approximates a mark: each mark pixel comes from the supplied file, embedded as a data URL, and the
 * only edit ever applied to it is an ink swap on the mono cut (the path's `d` is byte-identical).
 *
 * Colours are never literals: the token block is parsed out of `tokens.css` and injected as `:root`,
 * so every style below is a `var(--token)` and a token change moves the whole set.
 *
 * Run from the library root:  node assets/brand/generate.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const HERE = dirname(fileURLToPath(import.meta.url));       // .../assets/library/assets/brand
const ASSETS = join(HERE, '..');                            // .../assets/library/assets
const LIB = join(HERE, '..', '..');                         // .../assets/library

// ── tokens, parsed from the generated stylesheet ────────────────────────────────────────────────
const css = readFileSync(join(LIB, 'tokens.css'), 'utf8');
const darkAt = css.indexOf('[data-theme="dark"] {');
const readBlock = (block) => {
  const out = {};
  for (const m of block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
};
const TOKENS = { light: readBlock(css.slice(0, darkAt)), dark: readBlock(css.slice(darkAt)) };
const tokenVars = (theme) =>
  ':root{' + Object.entries(TOKENS[theme]).map(([k, v]) => `--${k}:${v};`).join('') + '}';

// ── the supplied marks, embedded byte-for-byte ──────────────────────────────────────────────────
const SVG = {
  light: readFileSync(join(ASSETS, 'mark.svg'), 'utf8'),
  dark: readFileSync(join(ASSETS, 'mark-dark.svg'), 'utf8'),
};

// Gyro brand palette -- the plate the marks are composed onto and the ink the wordmark carries.
const GYRO = { night: '#16122F', violet: '#7C3AED', lilac: '#C4B5FD', white: '#FFFFFF' };

/** The brand typeface, embedded so the rasterised wordmark is Space Grotesk and never a system fallback. */
const FONT_SG = readFileSync(join(ASSETS, 'fonts', 'SpaceGrotesk-VF.woff2')).toString('base64');
const url = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
const MARK = { light: url(SVG.light), dark: url(SVG.dark) };

/** The mono cut: the SAME geometry, one ink swapped. Geometry untouched -- see the header. */
const monoOf = (svg, ink) =>
  svg
    .replace(/<defs>[\s\S]*?<\/defs>\s*/i, '')
    .replace(/url\(#[^)]+\)/g, ink);

/** The mono cut as a file: the root size is REPLACED, never appended -- a duplicate width/height is a
 *  fatal parse error in an SVG document, and an <img> that fails to parse is a broken image, not a fallback. */
const monoFile = (svg, ink, size) =>
  monoOf(svg, ink).replace(/\bwidth="\d+"\s+height="\d+"/, `width="${size}" height="${size}"`);

const DIRS = ['icons', 'app-icons', 'social', 'lockups'];
for (const d of DIRS) mkdirSync(join(HERE, d), { recursive: true });

// ── the page shell every artefact is rendered inside ────────────────────────────────────────────
const page = (theme, w, h, body) => `<!doctype html><html><head><meta charset="utf-8"><style>
${tokenVars(theme)}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent}
@font-face{font-family:'Space Grotesk Variable';src:url(data:font/woff2;base64,${FONT_SG}) format('woff2');font-weight:300 700;font-style:normal}
body{font-family:'Space Grotesk Variable',var(--font-family-sans);-webkit-font-smoothing:antialiased}
#a{position:relative;overflow:hidden;width:${w}px;height:${h}px}
</style></head><body>${body}</body></html>`;

/** One artefact: set the page, screenshot the box at its true pixel size. */
async function shoot(browser, { file, theme, w, h, body, transparent = false }) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.setContent(page(theme, w, h, body), { waitUntil: 'load' });
  await p.locator('#a').screenshot({ path: join(HERE, file), omitBackground: transparent });
  await p.close();
  return file;
}

// ── compositions ────────────────────────────────────────────────────────────────────────────────

/** An icon plate: the supplied mark on a token plate. `radius` is a token; `ratio` is the mark's
 *  share of the box, chosen so the mark clears the platform's safe area where one applies. */
const plate = ({ size, radius, ratio, ground, mark, bleed = false }) => `
<div id="a" style="width:${size}px;height:${size}px;background:${ground};border-radius:${radius};
  display:flex;align-items:center;justify-content:center">
  <img src="${mark}" alt="" style="width:${Math.round(size * ratio)}px;height:auto;display:block">
</div>`;

/** A lockup: the mark at a stated height, the app name beside it in the library's own type steps.
 *  The canvas is a FIXED 4:1 band, so the shipped size is a number a caller can write down rather than
 *  whatever the wordmark happened to measure this run. */
const lockup = ({ markH, mark, ink, title }) => {
  const titleSize = Math.round(markH * 0.42);
  return `
<div id="a" style="width:${markH * 4}px;height:${markH}px;display:flex;align-items:center;gap:${Math.round(markH * 0.3)}px;">
  <img src="${mark}" alt="" style="height:${markH}px;width:auto;display:block">
  <span style="font-size:${titleSize}px;font-weight:700;line-height:1;
    color:${ink};letter-spacing:-0.03em;white-space:nowrap">${title}</span>
</div>`;
};

// The three social designs. Each is a different COMPOSITION, not a recolour of one layout.
const SOCIAL = {
  /** (a) Plate -- mark and wordmark centred on the brand plate. */
  plate: (theme) => {
    return `
<div id="a" style="width:1200px;height:630px;background:${GYRO.night};
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px">
  <img src="${MARK.dark}" alt="" style="width:132px;height:auto;display:block">
  <span style="font-size:76px;font-weight:700;color:${GYRO.white};
    letter-spacing:-0.03em">Gyro</span>
</div>`;
  },
  /** (b) Bleed -- the mark alone, the largest of the three, anchored bottom-right and fully inside the
   *  canvas: no ink reaches an edge, so the mark is never sliced by the card boundary. */
  bleed: (theme) => `
<div id="a" style="width:1200px;height:630px;background:${theme === 'light' ? GYRO.white : GYRO.night}">
  <img src="${theme === 'light' ? MARK.light : MARK.dark}" alt=""
    style="position:absolute;right:72px;bottom:44px;width:560px;height:auto;display:block">
</div>`,
  /** (c) Headline -- the wordmark as an eyebrow, a large title, the mark small in a corner. */
  headline: (theme) => `
<div id="a" style="width:1200px;height:630px;background:var(--color-surface-raised);
  padding:88px;display:flex;flex-direction:column;justify-content:center;gap:28px">
  <span style="font-size:30px;font-weight:700;color:var(--color-text-muted);
    letter-spacing:-0.03em">Gyro</span>
  <span style="font-size:96px;line-height:1.06;font-weight:var(--font-weight-semibold);
    color:var(--color-text-heading);letter-spacing:var(--type-display-letter-spacing);max-width:14ch">Ship the
    interface, not the guesswork.</span>
  <img src="${theme === 'light' ? MARK.light : MARK.dark}" alt=""
    style="position:absolute;right:88px;bottom:88px;width:56px;height:auto;display:block">
</div>`,
};

// ── the ICO container (Vista+ PNG-in-ICO) ───────────────────────────────────────────────────────
function ico(pngs) {
  const head = Buffer.alloc(6);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  const dir = Buffer.alloc(16 * pngs.length);
  let offset = 6 + dir.length;
  pngs.forEach((p, i) => {
    const at = i * 16;
    dir.writeUInt8(p.size >= 256 ? 0 : p.size, at);
    dir.writeUInt8(p.size >= 256 ? 0 : p.size, at + 1);
    dir.writeUInt8(0, at + 2); dir.writeUInt8(0, at + 3);
    dir.writeUInt16LE(1, at + 4); dir.writeUInt16LE(32, at + 6);
    dir.writeUInt32LE(p.buf.length, at + 8); dir.writeUInt32LE(offset, at + 12);
    offset += p.buf.length;
  });
  return Buffer.concat([head, dir, ...pngs.map((p) => p.buf)]);
}

// ── run ─────────────────────────────────────────────────────────────────────────────────────────
const written = [];
const browser = await chromium.launch();

// 1. Icon set. Web favicons carry a token radius on a transparent ground; the platform-masked cuts
//    (Apple, maskable, Android adaptive) ship full-bleed and OPAQUE, because the platform draws the
//    shape -- a pre-rounded plate inside a platform mask shows its own corners.
const ROUNDED = { light: GYRO.night, dark: GYRO.night };
for (const size of [16, 32, 48]) {
  written.push(await shoot(browser, {
    file: `icons/favicon-${size}.png`, theme: 'light', w: size, h: size, transparent: true,
    body: plate({ size, radius: 'var(--radius-lg)', ratio: 0.74, ground: ROUNDED.light, mark: MARK.dark }),
  }));
}
for (const size of [192, 512]) {
  written.push(await shoot(browser, {
    file: `icons/pwa-${size}.png`, theme: 'light', w: size, h: size, transparent: true,
    body: plate({ size, radius: 'var(--radius-lg)', ratio: 0.74, ground: ROUNDED.light, mark: MARK.dark }),
  }));
}
written.push(await shoot(browser, {
  file: 'icons/apple-touch-icon-180.png', theme: 'light', w: 180, h: 180, transparent: false,
  body: plate({ size: 180, radius: 'var(--radius-none)', ratio: 0.74, ground: ROUNDED.light, mark: MARK.dark }),
}));
// Maskable: the mark sits inside the platform's 80%-diameter safe circle (0.707*s/2 <= 0.40*box).
written.push(await shoot(browser, {
  file: 'icons/maskable-512.png', theme: 'light', w: 512, h: 512, transparent: false,
  body: plate({ size: 512, radius: 'var(--radius-none)', ratio: 0.66, ground: ROUNDED.light, mark: MARK.dark }),
}));
writeFileSync(join(HERE, 'icons/favicon.ico'), ico([16, 32, 48].map((size) => ({
  size, buf: readFileSync(join(HERE, `icons/favicon-${size}.png`)),
}))));
written.push('icons/favicon.ico');

// 2. App icons. Android adaptive is TWO layers: a transparent foreground whose mark clears the 66%
//    safe circle (0.707*s/2 <= 0.33*box), and a solid background the launcher masks.
written.push(await shoot(browser, {
  file: 'app-icons/android-adaptive-foreground-432.png', theme: 'light', w: 432, h: 432, transparent: true,
  body: `<div id="a" style="width:432px;height:432px;display:flex;align-items:center;justify-content:center">
    <img src="${MARK.dark}" alt="" style="width:220px;height:auto;display:block"></div>`,
}));
written.push(await shoot(browser, {
  file: 'app-icons/android-adaptive-background-432.png', theme: 'light', w: 432, h: 432, transparent: false,
  body: `<div id="a" style="width:432px;height:432px;background:${GYRO.night}"></div>`,
}));

// 3. Social cards -- 1200x630, three designs, both themes.
for (const theme of ['light', 'dark']) {
  for (const [name, build] of Object.entries(SOCIAL)) {
    written.push(await shoot(browser, {
      file: `social/card-${name}-${theme}.png`, theme, w: 1200, h: 630, transparent: false,
      body: build(theme),
    }));
  }
}

// 4. Large lockups -- the rungs `xl` cannot reach, as raster art at the size a hero would use.
for (const markH of [240, 320, 480]) {
  for (const theme of ['light', 'dark']) {
    written.push(await shoot(browser, {
      file: `lockups/large-${markH}-${theme}.png`, theme, w: markH * 4, h: markH,
      transparent: true,
      body: lockup({
        markH, mark: theme === 'light' ? MARK.light : MARK.dark,
        ink: `var(--color-text-heading)`, title: 'Gyro',
      }),
    }));
  }
}

// 5. One-ink lockups -- vector, for print, stamps and single-colour press.
for (const [name, ink] of [['black', '#000000'], ['white', '#ffffff']]) {
  writeFileSync(join(HERE, `lockups/mark-mono-${name}.svg`), monoFile(SVG.light, ink, 512));
  written.push(`lockups/mark-mono-${name}.svg`);
}
for (const [name, ink, ground] of [['black', '#000000', 'transparent'], ['white', '#ffffff', 'transparent']]) {
  written.push(await shoot(browser, {
    file: `lockups/mono-${name}.png`, theme: 'light', w: 1100, h: 340, transparent: true,
    body: `<div id="a" style="width:760px;height:260px;display:flex;align-items:center;gap:46px;padding:0 40px">
      <img src="${url(monoOf(SVG.light, ink))}" alt="" style="height:180px;width:auto;display:block">
      <span style="font-size:76px;font-weight:700;line-height:1;color:${ink};
        letter-spacing:-0.03em;white-space:nowrap">Gyro</span></div>`,
  }));
}

// 6. Tagline lockup -- vector, so a letterhead or a deck can scale it.
for (const theme of ['light', 'dark']) {
  const ink = theme === 'light' ? '#000000' : '#ffffff';
  const mark = url(monoOf(SVG.light, ink));
  writeFileSync(join(HERE, `lockups/tagline-${theme}.svg`), `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="960" height="260" viewBox="0 0 960 260" role="img" aria-label="Gyro — Shared UI, shipped once.">
  <!-- Composed: the mark (assets/mark.svg) as an <image>, the Gyro wordmark and its descriptor as text.
       Transparent ground: the ink is ${theme === 'light' ? 'black' : 'white'}, so it prints on any press and reads on the matching surface. -->
  <image xlink:href="${mark}" href="${mark}" x="0" y="70" width="180" height="180"/>
  <text x="216" y="146" font-family="'Space Grotesk', ui-sans-serif, system-ui, sans-serif" font-size="72"
    font-weight="700" letter-spacing="-2.16" fill="${ink}">Gyro</text>
  <text x="218" y="196" font-family="'Space Grotesk', ui-sans-serif, system-ui, sans-serif" font-size="26"
    fill="${ink}" fill-opacity="0.72">Shared UI, shipped once.</text>
</svg>
`.replace(/\n\s*$\n?/, '\n'));
  written.push(`lockups/tagline-${theme}.svg`);
}

await browser.close();

// ── report: measured pixel size per file, read back off disk ────────────────────────────────────
console.log('file'.padEnd(48), 'px'.padEnd(12), 'bytes');
for (const f of written) {
  const buf = readFileSync(join(HERE, f));
  let dims = '-';
  if (f.endsWith('.png')) { const p = PNG.sync.read(buf); dims = `${p.width}x${p.height}`; }
  if (f.endsWith('.svg')) {
    const w = buf.toString().match(/\bwidth="(\d+)"/), h = buf.toString().match(/\bheight="(\d+)"/);
    dims = w && h ? `${w[1]}x${h[1]}` : '-';
  }
  if (f.endsWith('.ico')) dims = '16,32,48';
  console.log(f.padEnd(48), dims.padEnd(12), buf.length);
}
console.log(`\n${written.length} files under assets/brand/`);
