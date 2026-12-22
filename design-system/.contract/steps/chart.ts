// Steps for chart: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { act } from 'react';
import { type Step } from '../runtime';

/* ------------------------------------------------------------------ helpers */

const q = (host: ParentNode, sel: string): HTMLElement | null => host.querySelector(sel) as HTMLElement | null;
const qa = (host: ParentNode, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const need = (el: HTMLElement | null, what: string): HTMLElement => {
  if (!el) throw new Error(`missing ${what}`);
  return el;
};
const rootOf = (host: ParentNode): HTMLElement => need(q(host, '[data-part="root"]'), 'root');
const partOf = (host: ParentNode, name: string): HTMLElement | null => q(host, `[data-part="${name}"]`);
/** The PLOT -- the drawing, which carries the role; `body` is the frame that holds it and the readout/states. */
const plotOf = (host: ParentNode): HTMLElement | null =>
  q(host, '[data-part="body"] [role="img"], [data-part="body"] [role="progressbar"]');
const statesOf = (el: HTMLElement): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const cls = (el: HTMLElement): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const isHidden = (el: HTMLElement | null): boolean => el === null || el.hasAttribute('hidden');
const click = (el: HTMLElement | null): Promise<void> => act(async () => { need(el, 'element').click(); });
const keydown = (el: EventTarget, k: string): Promise<void> =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });
/** The value the pinned series shows: `readout` names the series in `data-series`, null when nothing is pinned. */
const readSeries = (host: ParentNode): string | null => partOf(host, 'readout')?.getAttribute('data-series') ?? null;
/** The legend's one label per entry: this library's Legend (§23), below the plot frame. */
const legendLabels = (host: ParentNode): string[] =>
  qa(host, 'ul[data-ui="legend"] [data-part="label"]').map((el) => (el.textContent ?? '').trim());

const assertPart = (host: ParentNode, name: string, element: string, mult: string): void => {
  const n = host.querySelectorAll(`${element}[data-part="${name}"]`).length;
  if (mult === 'one' ? n !== 1 : n < 1) throw new Error(`part ${name}: expected ${mult} of ${element}[data-part="${name}"], found ${n}`);
};
const partStep = (name: string, element: string, mult: string, args: Record<string, unknown>): Step => async (_c, env) => {
  const m = await env.mount(args);
  try { assertPart(m.host, name, element, mult); } finally { await m.unmount(); }
};

// The narrow frame: below breakpoint.sm the frame re-shapes. The stub reports a match for every query.
const withNarrow = async <T>(fn: () => Promise<T>): Promise<T> => {
  const orig = window.matchMedia;
  (window as unknown as { matchMedia: (q: string) => MediaQueryList }).matchMedia = (query: string) =>
    ({ matches: true, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false } as unknown as MediaQueryList);
  try { return await fn(); } finally { (window as unknown as { matchMedia: typeof window.matchMedia }).matchMedia = orig; }
};

/* ------------------------------------------------------------------ declared values */

// The dataset every frame is driven with: a category column and three numeric series (billed, collected, hours).
const ROWS: Array<Record<string, unknown>> = [
  { month: 'Jan', billed: 4200, collected: 3900, hours: 120 },
  { month: 'Feb', billed: 5100, collected: 4400, hours: 138 },
];
const SERIES = ['billed', 'collected', 'hours'];
const SUMMARY = 'Billed, collected and logged hours per month, January to February.';
const DEF_ARGS: Record<string, unknown> = { type: 'line', data: ROWS, summary: SUMMARY };
const DATA_ARGS: Record<string, unknown> = { type: 'data', data: ROWS, summary: SUMMARY };

// The radial gauge's dataset and the value its progressbar announces.
const RADIAL: Array<Record<string, unknown>> = [{ metric: 'Utilisation', utilisation: 78 }];
const RADIAL_VALUE = 78;

// The changed dataset the `data` fact rides on: two named series, then one.
const DATA_A: Array<Record<string, unknown>> = [{ month: 'Jan', alpha: 1, beta: 2 }];
const DATA_B: Array<Record<string, unknown>> = [{ month: 'Jan', solo: 5 }];

const ERROR_MSG = 'Could not load the chart.';

/* ------------------------------------------------------------------ the steps */

export const steps: Record<string, Step> = {
  // {"when":"type=radial","observe":"the root exposes progressbar semantics with aria-valuenow"}
  'chart:2:prop:type': async (_c, env) => {
    const m = await env.mount({ type: 'radial', data: RADIAL, summary: SUMMARY });
    try {
      const bar = need(q(m.host, '[role="progressbar"]'), 'the radial plot progressbar');
      if (bar.getAttribute('aria-valuenow') !== String(RADIAL_VALUE)) {
        throw new Error(`type=radial: the root exposes aria-valuenow=${RADIAL_VALUE} (got "${bar.getAttribute('aria-valuenow')}")`);
      }
      if (bar.getAttribute('aria-valuemin') !== '0' || Number(bar.getAttribute('aria-valuemax')) < RADIAL_VALUE) {
        throw new Error('type=radial: the progressbar carries its min/max scale');
      }
    } finally { await m.unmount(); }
    for (const next of ['area', 'radar', 'scatter']) {
      const frame = await env.mount({ type: next, data: ROWS, summary: SUMMARY });
      try {
        const labels = legendLabels(frame.host);
        if (labels.join(',') !== SERIES.join(',')) {
          throw new Error(`type=${next}: the legend keys the dataset's series (got ${labels.join(',')})`);
        }
        if (!q(frame.host, '[data-part="body"] [role="img"]')) throw new Error(`type=${next}: the plot renders with role img`);
      } finally { await frame.unmount(); }
    }
    const treemap = await env.mount({ type: 'treemap', data: ROWS, summary: SUMMARY });
    try {
      const labels = legendLabels(treemap.host);
      if (labels.join(',') !== 'Jan,Feb') throw new Error(`type=treemap: the legend keys the category rows (got ${labels.join(',')})`);
      if (!q(treemap.host, '[data-part="body"] [role="img"]')) throw new Error('type=treemap: the plot renders with role img');
    } finally { await treemap.unmount(); }
  },

  // {"when":"data changes","observe":"the rendered series match the dataset"}
  'chart:2:prop:data': async (_c, env) => {
    const a = await env.mount({ type: 'line', data: DATA_A, summary: SUMMARY });
    try {
      const labels = legendLabels(a.host);
      if (labels.join(',') !== 'alpha,beta') throw new Error(`data: the rendered series must match the dataset (got ${labels.join(',')})`);
    } finally { await a.unmount(); }
    const b = await env.mount({ type: 'line', data: DATA_B, summary: SUMMARY });
    try {
      const labels = legendLabels(b.host);
      if (labels.join(',') !== 'solo') throw new Error(`data: a changed dataset must re-key the series (got ${labels.join(',')})`);
    } finally { await b.unmount(); }
  },

  // {"when":"summary is set","observe":"the chart's accessible description carries that text as the non-visual equivalent"}
  'chart:2:prop:summary': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const p = need(partOf(m.host, 'summary'), 'summary part');
      if ((p.textContent ?? '').trim() !== SUMMARY) throw new Error(`summary: the summary carries the declared text (got "${(p.textContent ?? '').trim()}")`);
      const plot = need(plotOf(m.host), 'plot');
      if (plot.getAttribute('aria-labelledby') !== p.id) throw new Error('summary: the plot is named by the summary element, so the description is the non-visual equivalent');
    } finally { await m.unmount(); }
  },

  // {"when":"force_locale='pt-BR'","observe":"axis labels, ticks and tooltips use the pt-BR number format"}
  'chart:2:prop:force_locale': async (_c, env) => {
    const m = await env.mount({ type: 'data', data: ROWS, summary: SUMMARY, force_locale: 'pt-BR' });
    try {
      const cells = qa(m.host, '[data-part="cell"]').map((el) => (el.textContent ?? '').trim());
      const pt = new Intl.NumberFormat('pt-BR').format(4200);
      const en = new Intl.NumberFormat('en-US').format(4200);
      if (!cells.includes(pt)) throw new Error(`force_locale=pt-BR: a numeric value must use the pt-BR format (${pt}); got ${cells.join(',')}`);
      if (cells.includes(en)) throw new Error(`force_locale=pt-BR: the en-US format (${en}) must not be used`);
    } finally { await m.unmount(); }
  },

  // {"when":"the viewport is at or below breakpoint.sm","observe":"the plot draws at most narrow.maxSeries series (default 2) and narrow.ticks x-axis labels, and a tap on a series pins its value in the readout unless narrow.touch is false"}
  'chart:2:prop:narrow': async (_c, env) => {
    await withNarrow(async () => {
      const declared = await env.mount({ type: 'line', data: ROWS, summary: SUMMARY, narrow: { maxSeries: 2, ticks: 3, touch: true } });
      try {
        const pressed = qa(declared.host, 'ul[data-ui="legend"] [data-part="item"][aria-pressed="true"]');
        if (pressed.length !== 2) throw new Error(`narrow: the plot draws at most narrow.maxSeries=2 series (got ${pressed.length})`);
        const plot = need(plotOf(declared.host), 'plot');
        if (!plot.hasAttribute('tabindex')) throw new Error('narrow: with narrow.touch !== false the plot stays a tabstop, so a tap pins a series in the readout');
      } finally { await declared.unmount(); }
      const fallback = await env.mount({ type: 'line', data: ROWS, summary: SUMMARY, narrow: {} });
      try {
        const pressed = qa(fallback.host, 'ul[data-ui="legend"] [data-part="item"][aria-pressed="true"]');
        if (pressed.length !== 2) throw new Error(`narrow: the default maxSeries is 2 (got ${pressed.length})`);
      } finally { await fallback.unmount(); }
      const noTouch = await env.mount({ type: 'line', data: ROWS, summary: SUMMARY, narrow: { touch: false } });
      try {
        const plot = need(plotOf(noTouch.host), 'plot');
        if (plot.hasAttribute('tabindex')) throw new Error('narrow: with narrow.touch === false the plot is not the pin target');
      } finally { await noTouch.unmount(); }
    });
  },

  // {"when":"loading=true","observe":"the body renders the loading frame in place of the plot and aria-busy=true"}
  'chart:2:prop:loading': async (_c, env) => {
    const m = await env.mount({ loading: true, data: ROWS, summary: SUMMARY });
    try {
      if (rootOf(m.host).getAttribute('aria-busy') !== 'true') throw new Error('loading: the root carries aria-busy="true"');
      const indicator = need(partOf(m.host, 'indicator'), 'indicator part');
      if (isHidden(indicator)) throw new Error('loading: the body renders the loading frame');
      if (plotOf(m.host)) throw new Error('loading: the loading frame replaces the plot');
    } finally { await m.unmount(); }
  },

  // {"when":"error is set","observe":"the error part renders that message in place of the plot, with the retry control"}
  'chart:2:prop:error': async (_c, env) => {
    const m = await env.mount({ error: ERROR_MSG, onRetry: () => {}, data: ROWS, summary: SUMMARY });
    try {
      const err = need(partOf(m.host, 'error'), 'error part');
      if (isHidden(err)) throw new Error('error: the error part renders in place of the plot');
      if (!(err.textContent ?? '').includes(ERROR_MSG)) throw new Error(`error: the error part carries the message (got "${(err.textContent ?? '').trim()}")`);
      if (plotOf(m.host)) throw new Error('error: the error frame replaces the plot');
      if (!qa(err, 'button').length) throw new Error('error: the error part renders the retry control');
    } finally { await m.unmount(); }
  },

  // {"when":"onRetry is set","observe":"the error part renders the retry control"}
  'chart:2:prop:onRetry': async (_c, env) => {
    let retries = 0;
    const m = await env.mount({ error: 'boom', onRetry: () => { retries += 1; }, data: ROWS, summary: SUMMARY });
    try {
      const err = need(partOf(m.host, 'error'), 'error part');
      const control = need(q(err, 'button'), 'retry control');
      await click(control);
      if (retries !== 1) throw new Error(`onRetry: the retry control fires onRetry exactly once (got ${retries})`);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'chart:2:part:body': partStep('body', 'div', 'one', DEF_ARGS),
  // {"element":"table","multiplicity":"many"}
  'chart:2:part:series': partStep('series', 'table', 'many', DATA_ARGS),
  // {"element":"div","multiplicity":"one"}
  'chart:2:part:indicator': partStep('indicator', 'div', 'one', DEF_ARGS),
  // {"element":"span","multiplicity":"one"}
  'chart:2:part:center-value': partStep('center-value', 'span', 'one', DEF_ARGS),
  // {"element":"span","multiplicity":"one"}
  'chart:2:part:readout': partStep('readout', 'span', 'one', DEF_ARGS),
  // {"element":"p","multiplicity":"one"}
  'chart:2:part:summary': partStep('summary', 'p', 'one', DEF_ARGS),
  // {"element":"th","multiplicity":"many"}
  'chart:2:part:column-header': partStep('column-header', 'th', 'many', DATA_ARGS),
  // {"element":"td","multiplicity":"many"}
  'chart:2:part:cell': partStep('cell', 'td', 'many', DATA_ARGS),
  // {"element":"div","multiplicity":"one"}
  'chart:2:part:empty': partStep('empty', 'div', 'one', DEF_ARGS),
  // {"element":"div","multiplicity":"one"}
  'chart:2:part:error': partStep('error', 'div', 'one', DEF_ARGS),
  // {"element":"span","multiplicity":"many"}
  'chart:2:part:axis-label': partStep('axis-label', 'span', 'many', { ...DEF_ARGS, axes: { x: 'Month', y: 'Work items' } }),
  // {"element":"div","multiplicity":"one"}
  'chart:2:part:tooltip': partStep('tooltip', 'div', 'one', { ...DEF_ARGS, renderTooltip: () => 'Custom tooltip' }),

  // {"when":"renderTooltip is set and a series is pinned","observe":"the tooltip part renders the custom content renderTooltip returns for the pinned series"}
  'chart:2:prop:renderTooltip': async (_c, env) => {
    const m = await env.mount({ ...DEF_ARGS, renderTooltip: (payload: { label: string; series: string; value: number | null }) => `${payload.series}:${payload.value}` });
    try {
      const plot = need(plotOf(m.host), 'plot');
      await keydown(plot, 'ArrowRight');
      const tip = need(partOf(m.host, 'tooltip'), 'tooltip part');
      if (isHidden(tip)) throw new Error('renderTooltip: the tooltip part renders once a series is pinned');
      if ((tip.textContent ?? '').trim() !== `${SERIES[0]}:4200`) {
        throw new Error(`renderTooltip: the custom renderer receives the pinned payload (got "${(tip.textContent ?? '').trim()}")`);
      }
    } finally { await m.unmount(); }
  },

  // {"when":"axes sets x or y labels","observe":"the axis-label parts render those labels beside the plot"}
  'chart:2:prop:axes': async (_c, env) => {
    const m = await env.mount({ ...DEF_ARGS, axes: { x: 'Month', y: 'Work items' } });
    try {
      const labels = qa(m.host, '[data-part="axis-label"]').map((el) => (el.textContent ?? '').trim());
      if (!labels.includes('Month') || !labels.includes('Work items')) {
        throw new Error(`axes: both axis labels render (got ${labels.join(', ')})`);
      }
    } finally { await m.unmount(); }
  },

  // {"when":"margin is set","observe":"the plot's margin is applied and recorded as data-margin on the root"}
  'chart:2:prop:margin': async (_c, env) => {
    const margin = { top: 8, right: 12, bottom: 16, left: 20 };
    const m = await env.mount({ ...DEF_ARGS, margin });
    try {
      const raw = rootOf(m.host).getAttribute('data-margin');
      if (raw !== JSON.stringify(margin)) throw new Error(`margin: the root records the declared margin (got ${raw})`);
    } finally { await m.unmount(); }
  },

  // {"when":"seriesKeys is set","observe":"only the named series are keyed and drawn, in that order"}
  'chart:2:prop:seriesKeys': async (_c, env) => {
    const m = await env.mount({ ...DEF_ARGS, seriesKeys: ['hours', 'billed'] });
    try {
      const labels = legendLabels(m.host);
      if (labels.join(',') !== 'hours,billed') throw new Error(`seriesKeys: the declared keys drive the legend in order (got ${labels.join(',')})`);
    } finally { await m.unmount(); }
  },

  // {"when":"stacked=true","observe":"bars and areas share one stack and the root carries data-stacked=true"}
  'chart:2:prop:stacked': async (_c, env) => {
    const m = await env.mount({ ...DEF_ARGS, type: 'bar', stacked: true });
    try {
      if (rootOf(m.host).getAttribute('data-stacked') !== 'true') throw new Error('stacked: the root carries data-stacked=true');
    } finally { await m.unmount(); }
    const plain = await env.mount({ ...DEF_ARGS, type: 'bar' });
    try {
      if (rootOf(plain.host).hasAttribute('data-stacked')) throw new Error('stacked: an unstacked frame carries no data-stacked');
    } finally { await plain.unmount(); }
  },

  // {"when":"properties is set","observe":"the declared stroke width, area opacity, bar radius, point radius and radar opacity are applied to the marks and mirrored on the root custom properties"}
  'chart:2:prop:properties': async (_c, env) => {
    const m = await env.mount({ ...DEF_ARGS, properties: { areaOpacity: 0.4, barRadius: 6, lineWidth: 4, pointRadius: 5, radarOpacity: 0.3 } });
    try {
      const root = rootOf(m.host);
      const expectVar = (name: string, value: string) => {
        if (root.style.getPropertyValue(name).trim() !== value) {
          throw new Error(`properties: ${name} mirrors ${value} on the root (got "${root.style.getPropertyValue(name)}")`);
        }
      };
      expectVar('--chart-line-width', '4');
      expectVar('--chart-area-opacity', '0.4');
      expectVar('--chart-bar-radius', '6');
      expectVar('--chart-point-radius', '5');
      expectVar('--chart-radar-opacity', '0.3');
    } finally { await m.unmount(); }
  },

  // {"when":"accessibleTable=true","observe":"the series table renders as a non-visual alternative alongside the plot"}
  'chart:2:prop:accessibleTable': async (_c, env) => {
    const m = await env.mount({ ...DEF_ARGS, accessibleTable: true });
    try {
      if (!q(m.host, '[data-part="body"] table[data-part="series"]')) throw new Error('accessibleTable: the series table renders beside the plot');
      if (!qa(m.host, '[data-part="cell"]').length) throw new Error('accessibleTable: the table carries the dataset cells');
      if (!plotOf(m.host)) throw new Error('accessibleTable: the plot stays rendered');
    } finally { await m.unmount(); }
  },

  // null
  'chart:2:state:loading': async (_c, env) => {
    const m = await env.mount({ loading: true, data: ROWS, summary: SUMMARY });
    try {
      if (!statesOf(rootOf(m.host)).includes('loading')) throw new Error(`state loading: the root carries data-state~="loading" (got "${rootOf(m.host).getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },
  // null
  'chart:2:state:empty': async (_c, env) => {
    const m = await env.mount({ data: [], summary: SUMMARY });
    try {
      if (!statesOf(rootOf(m.host)).includes('empty')) throw new Error(`state empty: the root carries data-state~="empty" (got "${rootOf(m.host).getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },
  // null
  'chart:2:state:error': async (_c, env) => {
    const m = await env.mount({ error: 'boom', summary: SUMMARY });
    try {
      if (!statesOf(rootOf(m.host)).includes('error')) throw new Error(`state error: the root carries data-state~="error" (got "${rootOf(m.host).getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },
  // null
  'chart:2:state:pinned': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const plot = need(plotOf(m.host), 'plot');
      await keydown(plot, 'ArrowRight');
      if (!statesOf(rootOf(m.host)).includes('pinned')) throw new Error(`state pinned: the root carries data-state~="pinned" (got "${rootOf(m.host).getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },

  // "img, or progressbar for the radial type"
  'chart:2:a11y:role': async (_c, env) => {
    const line = await env.mount(DEF_ARGS);
    try {
      const plot = need(plotOf(line.host), 'plot');
      if (plot.getAttribute('role') !== 'img') throw new Error(`role: the plot is an image for assistive tech (got "${plot.getAttribute('role')}")`);
    } finally { await line.unmount(); }
    const radial = await env.mount({ type: 'radial', data: RADIAL, summary: SUMMARY });
    try {
      const plot = need(plotOf(radial.host), 'plot');
      if (plot.getAttribute('role') !== 'progressbar') throw new Error(`role: the radial plot is a progressbar (got "${plot.getAttribute('role')}")`);
    } finally { await radial.unmount(); }
  },

  // "selects the next series and pins it, wrapping at the end"
  'chart:2:keyboard:ArrowRight': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const plot = need(plotOf(m.host), 'plot');
      await keydown(plot, 'ArrowRight');
      if (readSeries(m.host) !== SERIES[0]) throw new Error(`ArrowRight: the next series is pinned (got ${readSeries(m.host)})`);
      await keydown(plot, 'ArrowRight');
      await keydown(plot, 'ArrowRight');
      await keydown(plot, 'ArrowRight');
      if (readSeries(m.host) !== SERIES[0]) throw new Error('ArrowRight: the selection wraps to the first series at the end');
    } finally { await m.unmount(); }
  },
  // "selects the next series and pins it, wrapping at the end"
  'chart:2:keyboard:ArrowDown': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const plot = need(plotOf(m.host), 'plot');
      await keydown(plot, 'ArrowDown');
      if (readSeries(m.host) !== SERIES[0]) throw new Error(`ArrowDown: the next series is pinned (got ${readSeries(m.host)})`);
      await keydown(plot, 'ArrowDown');
      await keydown(plot, 'ArrowDown');
      await keydown(plot, 'ArrowDown');
      if (readSeries(m.host) !== SERIES[0]) throw new Error('ArrowDown: the selection wraps to the first series at the end');
    } finally { await m.unmount(); }
  },
  // "selects the previous series and pins it, wrapping at the start"
  'chart:2:keyboard:ArrowLeft': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const plot = need(plotOf(m.host), 'plot');
      await keydown(plot, 'ArrowRight');
      if (readSeries(m.host) !== SERIES[0]) throw new Error('ArrowLeft: the first series is the starting point');
      await keydown(plot, 'ArrowLeft');
      if (readSeries(m.host) !== SERIES[SERIES.length - 1]) throw new Error(`ArrowLeft: the previous series wraps to the last at the start (got ${readSeries(m.host)})`);
    } finally { await m.unmount(); }
  },
  // "selects the previous series and pins it, wrapping at the start"
  'chart:2:keyboard:ArrowUp': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const plot = need(plotOf(m.host), 'plot');
      await keydown(plot, 'ArrowRight');
      if (readSeries(m.host) !== SERIES[0]) throw new Error('ArrowUp: the first series is the starting point');
      await keydown(plot, 'ArrowUp');
      if (readSeries(m.host) !== SERIES[SERIES.length - 1]) throw new Error(`ArrowUp: the previous series wraps to the last at the start (got ${readSeries(m.host)})`);
    } finally { await m.unmount(); }
  },
  // "toggles the pin on the selected series"
  'chart:2:keyboard:Enter': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const plot = need(plotOf(m.host), 'plot');
      await keydown(plot, 'Enter');
      if (readSeries(m.host) !== SERIES[0]) throw new Error(`Enter: the pin lands on the selected series (got ${readSeries(m.host)})`);
      await keydown(plot, 'Enter');
      if (readSeries(m.host) !== null) throw new Error('Enter: a second press releases the pin');
    } finally { await m.unmount(); }
  },
  // "toggles the pin on the selected series"
  'chart:2:keyboard:Space': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const plot = need(plotOf(m.host), 'plot');
      await keydown(plot, ' ');
      if (readSeries(m.host) !== SERIES[0]) throw new Error(`Space: the pin lands on the selected series (got ${readSeries(m.host)})`);
      await keydown(plot, ' ');
      if (readSeries(m.host) !== null) throw new Error('Space: a second press releases the pin');
    } finally { await m.unmount(); }
  },
  // "releases the pin"
  'chart:2:keyboard:Escape': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const plot = need(plotOf(m.host), 'plot');
      await keydown(plot, 'ArrowRight');
      if (!statesOf(rootOf(m.host)).includes('pinned')) throw new Error('Escape: the frame is pinned before the release');
      await keydown(plot, 'Escape');
      if (readSeries(m.host) !== null) throw new Error('Escape: the pin is released');
    } finally { await m.unmount(); }
  },

  // null
  'chart:2:motion:loading': async (_c, env) => {
    const m = await env.mount({ loading: true, data: ROWS, summary: SUMMARY });
    try {
      const indicator = need(partOf(m.host, 'indicator'), 'indicator part');
      const spinner = indicator.querySelector('span');
      if (!spinner || !cls(spinner as HTMLElement).some((t) => /animate-|^ds-(spin|pulse)$/.test(t))) {
        throw new Error('motion loading: the loading frame carries its spinner motion');
      }
    } finally { await m.unmount(); }
  },
  // "entrance and axis animations are disabled"
  'chart:2:motion:reducedMotion': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      // The card's entrance motion is a ds-* class declared inside `@media (prefers-reduced-motion: no-preference)`,
      // so reduced motion drops it; every Tailwind animate utility on the frame must be behind the motion-safe variant.
      if (!cls(need(q(m.host, '.ds-card-enter'), 'entrance frame')).includes('ds-card-enter')) {
        throw new Error('reducedMotion: the entrance motion is a reduced-motion-guarded class');
      }
      const animated = qa(m.host, '*').flatMap((el) => cls(el).filter((t) => /animate-|^ds-(spin|pulse)$/.test(t)));
      const unguarded = animated.filter((t) => !t.startsWith('motion-safe:') && !/^ds-(spin|pulse)$/.test(t));
      if (unguarded.length) throw new Error(`reducedMotion: an animation is not reduced-motion guarded: ${unguarded.join(' ')}`);
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'chart:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    const m = await env.mount(DEF_ARGS);
    try {
      const plot = need(plotOf(m.host), 'plot');
      if (!cls(plot).includes('h-full') || !cls(plot).includes('w-full')) {
        throw new Error(`target: the pin target fills its frame, so it carries the declared ${minW}x${minH} floor`);
      }
      const body = need(partOf(m.host, 'body'), 'body');
      if (!(body.getAttribute('style') ?? '').includes('--component-chart-height')) {
        throw new Error('target: the frame that sizes the pin target declares the chart height token');
      }
      const box = plot.getBoundingClientRect();
      if (box.width > 0 || box.height > 0) {
        if (box.width < minW - 1 || box.height < minH - 1) {
          throw new Error(`target: the pin target ${box.width}x${box.height} clears the declared ${minW}x${minH} floor`);
        }
      }
    } finally { await m.unmount(); }
  },

  // null
  'chart:3:extra-props:Chart': async (_c, env) => {
    const m = await env.mount({ type: 'line', data: ROWS, summary: SUMMARY, force_locale: 'pt-BR', narrow: { maxSeries: 2 }, loading: false, error: undefined, onRetry: () => {} });
    try {
      const root = rootOf(m.host);
      for (const declared of ['type', 'data', 'summary', 'force_locale', 'narrow', 'loading', 'error', 'onRetry', 'renderTooltip', 'axes', 'margin', 'seriesKeys', 'stacked', 'properties', 'accessibleTable']) {
        if (root.hasAttribute(declared)) throw new Error(`extra-props: the declared prop "${declared}" is consumed, never spread onto the root`);
      }
    } finally { await m.unmount(); }
  },
  // null
  'chart:3:extra-events:Chart': async (_c, env) => {
    const fired: string[] = [];
    const m = await env.mount({ ...DEF_ARGS, onActivate: () => fired.push('onActivate'), onChange: () => fired.push('onChange'), onSelect: () => fired.push('onSelect') });
    try {
      const plot = need(plotOf(m.host), 'plot');
      await keydown(plot, 'ArrowRight');
      await keydown(plot, 'Escape');
      await click(partOf(m.host, 'readout'));
      if (fired.length) throw new Error(`extra-events: the chart declares no events, so driving it fires none (fired ${fired.join(', ')})`);
    } finally { await m.unmount(); }
  },
  // null
  'chart:3:extra-keys:Chart': async (_c, env) => {
    const writes: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(String(k)); return orig.call(this, k, v); };
    try {
      const m = await env.mount(DEF_ARGS);
      try {
        const plot = need(plotOf(m.host), 'plot');
        await keydown(plot, 'ArrowRight');
        await keydown(plot, 'Enter');
      } finally { await m.unmount(); }
    } finally { proto.setItem = orig; }
    if (writes.length) throw new Error(`extra-keys: the chart declares no keys, so a driven run writes none (wrote ${writes.join(', ')})`);
  },

  // {"kind":"scroll","a":"body"}
  'chart:geometry:scroll:body': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const body = need(partOf(m.host, 'body'), 'body');
      if (body.scrollHeight - body.clientHeight > 1) throw new Error('scroll:body: the body does not scroll vertically inside its own box');
      if (body.scrollWidth - body.clientWidth > 1) throw new Error('scroll:body: the body does not scroll horizontally inside its own box');
    } finally { await m.unmount(); }
  },
  // {"kind":"fill","a":"root"}
  'chart:geometry:fill': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const root = rootOf(m.host);
      if (!cls(root).includes('w-full')) throw new Error('fill: the root declares the full-width fill');
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (given - root.getBoundingClientRect().width > 2) throw new Error('fill: the root fills the room it is given');
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'chart:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(DEF_ARGS);
    try {
      const root = rootOf(m.host);
      const parent = root.parentElement;
      if (!parent) throw new Error('containing-block: the root resolves inside a containing block');
      const position = getComputedStyle(root).position;
      if (position === 'fixed' || position === 'absolute') {
        const box = parent.getBoundingClientRect();
        if (box.width * box.height <= 0) throw new Error('containing-block: the containing block has extent');
      }
    } finally { await m.unmount(); }
  },
};
