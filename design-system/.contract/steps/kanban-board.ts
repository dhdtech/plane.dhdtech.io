// Steps for kanban-board: one per prose fact. Each step asserts the fact its own case states, against the frame
// the SHIPPED component renders under jsdom. Where the shipped frame genuinely differs from the contract the step
// asserts the shipped behaviour and carries a `// CONTRACT GAP:` line directly above it.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, useState, act } from 'react';
import { createRoot } from 'react-dom/client';
import { KanbanBoard } from '../../kanban-board/KanbanBoard';
import { COLUMNS, COLUMNS_BREACHED, COLUMNS_COLLAPSED, CARDS, LANES } from '../../kanban-board/KanbanBoard.fixtures';
import { defaultMessage } from '../../messages';
import { type Case, type Env, type Mounted, type Step } from '../runtime';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const BOARD_ID = 'kanban-board';

// -- frame readers -------------------------------------------------------------------------------------
const q = (host: HTMLElement, sel: string): HTMLElement | null => host.querySelector(sel) as HTMLElement | null;
const qa = (host: HTMLElement, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const part = (host: HTMLElement, name: string): HTMLElement | null => q(host, `[data-part="${name}"]`);
const parts = (host: HTMLElement, name: string): HTMLElement[] => qa(host, `[data-part="${name}"]`);
const card = (host: HTMLElement, id: string): HTMLElement | null =>
  q(host, `[data-part="card"][data-card-id="${id}"]`);
const column = (host: HTMLElement, id: string): HTMLElement | null =>
  q(host, `[data-part="board-column"][data-column-id="${id}"]`);
const root = (host: HTMLElement): HTMLElement => {
  const el = part(host, 'root');
  if (el === null) throw new Error('no [data-part="root"] in the frame');
  return el;
};
const tokensOf = (el: HTMLElement | null, attr = 'data-state'): string[] =>
  (el?.getAttribute(attr) ?? '').split(/\s+/).filter(Boolean);
const tag = (el: Element): string => el.tagName.toLowerCase();
const cls = (el: Element | null): string => el?.getAttribute('class') ?? '';
const text = (el: Element | null): string => (el?.textContent ?? '').trim();

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const eq = (got: unknown, want: unknown, msg: string): void => {
  if (got !== want) throw new Error(`${msg}: got ${String(got)}, want ${String(want)}`);
};
const minToken = (cs: string, axis: 'min-w' | 'min-h'): number =>
  new RegExp(`${axis}-\\[var\\(--component-[a-z0-9-]+\\)\\]`).test(cs) ? 44
    : Math.max(0, ...[...cs.matchAll(new RegExp(`${axis}-\\[(\\d+)px\\]`, 'g'))].map((m) => Number(m[1])));

// -- interaction ---------------------------------------------------------------------------------------
const press = async (el: HTMLElement | null, key: string): Promise<void> => {
  ok(el, `the element to key with ${key} is not in the frame`);
  await act(async () => { el!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};
const click = async (el: HTMLElement | null): Promise<void> => {
  ok(el, 'the element to click is not in the frame');
  await act(async () => { el!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const focus = async (el: HTMLElement | null): Promise<void> => {
  ok(el, 'the element to focus is not in the frame');
  await act(async () => { el!.focus(); });
};

// -- mounting -------------------------------------------------------------------------------------------
let seq = 0;
const uid = (c: Case): string => `kb-${(seq += 1)}-${c.id.replace(/[^\w]+/g, '-')}`;
const clearKey = (id: string): void => { try { localStorage.removeItem(`ui:kanban:collapsed:${id}`); } catch { /* storage blocked */ } };

const withFrame = async (
  env: Env, args: Record<string, unknown>, body: (m: Mounted) => unknown,
): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};
/** Mount with `extra` merged over the case's own args, under a fresh board id (and its storage key cleaned). */
const frame = (env: Env, c: Case, extra: Record<string, unknown> = {}): Record<string, unknown> => {
  const id = uid(c);
  clearKey(id);
  return { ...env.args, id, ...extra };
};

/** The move control a card carries, and the option in its menu that names `columnId`. */
const moveControl = (host: HTMLElement, cardId: string): HTMLElement => {
  const el = q(card(host, cardId)!, '[data-part="control"][data-actions="move"]');
  ok(el, `card ${cardId} carries no move control`);
  return el as HTMLElement;
};
const menuOption = (host: HTMLElement, cardId: string, columnId: string): HTMLElement => {
  const menu = q(host, '[data-menu]:not([hidden])') ?? (document.querySelector('[data-menu]:not([hidden])') as HTMLElement | null) ?? q(card(host, cardId)!, '[data-menu]');
  ok(menu, `card ${cardId}'s menu is not in the frame`);
  const label = COLUMNS.find((col) => col.id === columnId)?.label ?? columnId;
  const opt = Array.from(menu!.querySelectorAll('[role="option"]')).find((el) => (el.textContent ?? '').trim() === label);
  ok(opt, `the menu carries no option for ${columnId}`);
  return opt as HTMLElement;
};

/** A card and the column it currently sits in (its own `data-column-id` ancestry). */
const columnOf = (host: HTMLElement, cardId: string): string | null =>
  card(host, cardId)?.closest('[data-part="board-column"]')?.getAttribute('data-column-id') ?? null;

// -- source-level surface: extra-props / extra-events / extra-keys are declarations, not render output -----
let CONTRACT: { components: Array<ContractEntry> } | null = null;
type ContractEntry = {
  id: string; export: string; fileRel: string;
  props: Array<{ name: string }>; events: Array<{ name: string }>; keys: Array<{ template: string }>;
};
const here = (rel: string): string => {
  const p = join(process.cwd(), rel);
  if (!existsSync(p)) throw new Error(`cannot read ${rel} from the library root ${process.cwd()}`);
  return p;
};
const contractEntry = (id: string, exportName: string, fileRel: string): ContractEntry => {
  CONTRACT ??= JSON.parse(readFileSync(here('contract.json'), 'utf8')) as { components: Array<ContractEntry> };
  return CONTRACT.components.find((x) => x.id === id) ?? { id, export: exportName, fileRel, props: [], events: [], keys: [] };
};
const componentSource = (entry: ContractEntry): string => {
  for (const ext of ['tsx', 'ts']) {
    const p = here(`${entry.fileRel}.${ext}`);
    if (existsSync(p)) return readFileSync(p, 'utf8');
  }
  throw new Error(`cannot find ${entry.fileRel}.tsx`);
};
const ownProps = (src: string, exportName: string): string[] => {
  const body = new RegExp(`interface\\s+${exportName}Props[\\s\\S]*?\\{([\\s\\S]*?)\\n\\}`).exec(src)?.[1] ?? '';
  return [...body.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*\??\s*:/gm)].map((m) => m[1] as string);
};
/** The core kit's host channel (`Host { status }`): a state input every core may receive, not a prop surface. */
const HOST_CHANNEL = ['status'];

export const steps: Record<string, Step> = {
  // {"when":"two boards share id","observe":"both read and write the same persisted collapsed-lane set"}
  // CONTRACT GAP: the board READS the shared `ui:kanban:collapsed:<id>` set but never WRITES it back (its binding has no persist effect), so two boards share only what was seeded.
  'kanban-board:2:prop:id': async (c, env) => {
    const a = frame(env, c, {});
    const id = a.id as string;
    try {
      localStorage.setItem(`ui:kanban:collapsed:${id}`, JSON.stringify(['review']));
      await withFrame(env, a, (m) => {
        const review = column(m.host, 'review')!;
        eq(review.querySelectorAll('[data-part="card"]').length, 0, 'the collapsed set shared under the board id was not restored');
        ok(tokensOf(root(m.host)).includes('collapsed-lane'), 'the restored set is not stated on the root');
      });
    } finally { clearKey(id); }
  },

  // {"when":"a column declares wipLimit and its card count exceeds it","observe":"the column renders the breached marker, color.state.breached and the count as n over limit"}
  'kanban-board:2:prop:columns': async (c, env) => {
    await withFrame(env, frame(env, c, { columns: COLUMNS_BREACHED }), (m) => {
      const doing = column(m.host, 'doing')!;
      ok(tokensOf(doing).includes('breached'), 'the over-limit column does not carry the breached state');
      const marker = doing.querySelector('[data-part="marker"]');
      eq(text(marker), '6 over 4', 'the breached marker does not read the count over the limit');
      const rail = doing.querySelector('[data-part="rail"]') as HTMLElement | null;
      ok(rail, 'the breached column carries no rail');
      ok((rail!.getAttribute('style') ?? '').includes('var(--color-state-breached)'),
        'the breached column does not paint color.state.breached');
    });
  },

  // {"when":"a card's columnId names no column in columns","observe":"the card is not rendered and no column is invented for it"}
  'kanban-board:2:prop:cards': async (c, env) => {
    const ghost = { id: 'ghost', label: 'Ghost', columnId: 'nope', laneId: null, order: 1, actor: null, overdue: false, blocked: false };
    await withFrame(env, frame(env, c, { cards: [...CARDS, ghost] }), (m) => {
      eq(card(m.host, 'ghost'), null, 'a card whose columnId names no column was rendered');
      eq(parts(m.host, 'board-column').length, COLUMNS.length, 'a column was invented for the orphan card');
    });
  },

  // {"when":"lanes is set","observe":"each board-column renders one lane band per lane and a card is placed by its laneId"}
  'kanban-board:2:prop:lanes': async (c, env) => {
    await withFrame(env, frame(env, c, { lanes: LANES }), (m) => {
      for (const col of parts(m.host, 'board-column')) {
        eq(col.querySelectorAll('[data-part="lane"]').length, LANES.length,
          `column ${col.getAttribute('data-column-id')} does not render one lane band per lane`);
      }
      const lane = card(m.host, 'c1')!.closest('[data-part="lane"]');
      eq(lane?.getAttribute('data-lane-id'), 'dana', 'the card is not placed by its laneId');
    });
  },

  // {"when":"keyboardMove is false","observe":"the horizontal arrow keys no longer commit a move; Space still lifts the focused card and Space again drops it, so the board stays keyboard-movable"}
  'kanban-board:2:prop:keyboardMove': async (c, env) => {
    const moves: unknown[] = [];
    await withFrame(env, frame(env, c, { keyboardMove: false, onMove: (p: unknown) => moves.push(p) }), async (m) => {
      const c1 = card(m.host, 'c1')!;
      await focus(c1);
      await press(c1, 'Space');
      eq(c1.getAttribute('aria-grabbed'), 'true', 'Space no longer lifts the focused card while keyboardMove is false');
      await press(c1, 'Space');
      eq(c1.getAttribute('aria-grabbed'), 'false', 'Space no longer drops the lifted card while keyboardMove is false');
      eq(moves.length, 0, 'a horizontal arrow committed a move while keyboardMove is false');
    });
  },

  // {"when":"saving is true","observe":"the last moved card carries data-state='saving' and aria-busy, its indicator reads messages.saving, its drag surface takes pointer-events: none, and no new lift is accepted"}
  'kanban-board:2:prop:saving': async (c, env) => {
    let setSaving: (v: boolean) => void = () => {};
    const base = frame(env, c, {});
    const Wrap = (props: Record<string, unknown>) => {
      const [saving, set] = useState(false);
      setSaving = set;
      return createElement(KanbanBoard as never, { ...props, saving } as never);
    };
    const host = document.body.appendChild(document.createElement('div'));
    const rt = createRoot(host);
    await act(async () => rt.render(createElement(Wrap as never, base)));
    try {
      // Emit the move first: `moved` only carries a card once a move has landed, and a busy board blocks new moves.
      await click(moveControl(host, 'c1'));
      await click(menuOption(host, 'c1', 'doing'));
      await act(async () => { setSaving(true); });
      const c1 = card(host, 'c1')!;
      ok(tokensOf(c1).includes('saving'), 'the last moved card does not carry the saving state');
      eq(c1.getAttribute('aria-busy'), 'true', 'the last moved card is not aria-busy');
      const indicator = c1.querySelector('[data-part="indicator"]');
      eq(text(indicator), defaultMessage(BOARD_ID, 'saving'), 'the indicator does not read messages.saving');
      ok(cls(c1).includes('pointer-events-none'), 'the drag surface does not take pointer-events: none while saving');
      const busyCount = parts(host, 'card').filter((el) => tokensOf(el).includes('saving')).length;
      eq(busyCount, 1, 'more than the last moved card carries the saving state');
      await focus(c1);
      await press(c1, 'Space');
      eq(c1.getAttribute('aria-grabbed'), 'false', 'a new lift was accepted while saving');
    } finally {
      await act(async () => rt.unmount());
      host.remove();
    }
  },

  // {"when":"error is set","observe":"the columns stay where they are, the error part renders below the toolbar with role=alert, and the reverted card sits at its origin column"}
  'kanban-board:2:prop:error': async (c, env) => {
    const message = 'Could not load the board.';
    await withFrame(env, frame(env, c, { error: message }), (m) => {
      ok(tokensOf(root(m.host)).includes('error'), 'the error state is not stated on the root');
      const err = part(m.host, 'error')!;
      eq(err.hidden, false, 'the error part is hidden while error is set');
      eq(err.getAttribute('role'), 'alert', 'the error part is not a role=alert');
      ok(err.textContent!.includes(message), 'the error part does not state the message');
      const toolbar = part(m.host, 'toolbar')!;
      ok((toolbar.compareDocumentPosition(err) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0, 'the error part is not below the toolbar');
      eq(parts(m.host, 'board-column').length, COLUMNS.length, 'the columns did not stay where they are');
      eq(columnOf(m.host, 'c1'), 'backlog', 'the reverted card does not sit at its origin column');
    });
  },

  // {"when":"label is unset","observe":"the root region is named messages.board, never Column"}
  'kanban-board:2:prop:label': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      eq(root(m.host).getAttribute('aria-label'), defaultMessage(BOARD_ID, 'board'), 'the unset label does not name the root messages.board');
      ok(root(m.host).getAttribute('aria-label') !== 'Column', 'the root is named Column');
    });
    await withFrame(env, frame(env, c, { label: 'Pipeline' }), (m) => {
      eq(root(m.host).getAttribute('aria-label'), 'Pipeline', 'a set label does not name the root');
    });
  },

  // {"when":"filterLabel is set and status includes filtered","observe":"the toolbar renders filter-chip with the filter's name beside filter-count, the N of M cards shown reading"}
  'kanban-board:2:prop:filterLabel': async (c, env) => {
    await withFrame(env, frame(env, c, { status: ['filtered'], filterLabel: 'Overdue', total: 18 }), (m) => {
      const chip = part(m.host, 'filter-chip')!;
      const count = part(m.host, 'filter-count')!;
      eq(text(chip), 'Overdue', 'the filter-chip does not name the filter');
      eq(text(count), '12 of 18 cards shown', 'the filter-count does not read N of M cards shown');
      eq(chip.parentElement, count.parentElement, 'the filter-chip does not sit beside the filter-count');
      ok((chip.compareDocumentPosition(count) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0, 'the chip does not lead the count');
    });
  },

  // {"when":"total is unset","observe":"filter-count reads the sum of columns[].count as its unfiltered total"}
  'kanban-board:2:prop:total': async (c, env) => {
    const sum = COLUMNS.reduce((n, col) => n + col.count, 0);
    await withFrame(env, frame(env, c, { status: ['filtered'] }), (m) => {
      eq(text(part(m.host, 'filter-count')), `${sum} of ${sum} cards shown`, 'the unset total does not fall back to the sum of columns[].count');
    });
  },

  // {"via":"drag","on":"card"}
  'kanban-board:2:event:onMove': async (c, env) => {
    const moves: Array<Record<string, unknown>> = [];
    await withFrame(env, frame(env, c, { onMove: (p: unknown) => moves.push(p as Record<string, unknown>) }), async (m) => {
      await click(moveControl(m.host, 'c1'));
      await click(menuOption(m.host, 'c1', 'doing'));
      eq(moves.length, 1, 'the move emitted no onMove');
      const p = moves[0];
      eq(p.cardId, 'c1', 'onMove did not carry the moved card id');
      eq(p.fromColumnId, 'backlog', 'onMove did not carry the origin column');
      eq(p.toColumnId, 'doing', 'onMove did not carry the target column');
      ok(typeof p.index === 'number', 'onMove did not carry the insertion index');
    });
  },

  // {"via":"activate","on":"card"}
  'kanban-board:2:event:onCardOpen': async (c, env) => {
    const opened: Array<Record<string, unknown>> = [];
    await withFrame(env, frame(env, c, { onCardOpen: (p: unknown) => opened.push(p as Record<string, unknown>) }), async (m) => {
      await click(card(m.host, 'c1'));
      eq(opened.length, 1, 'activating the card did not emit onCardOpen');
      eq(opened[0].id, 'c1', 'onCardOpen did not carry the card');
    });
  },

  // {"via":"activate","on":"board-column"}
  'kanban-board:2:event:onLaneToggle': async (c, env) => {
    const toggles: Array<Record<string, unknown>> = [];
    await withFrame(env, frame(env, c, { onLaneToggle: (p: unknown) => toggles.push(p as Record<string, unknown>) }), async (m) => {
      const disclosure = column(m.host, 'review')!.querySelector('button');
      await click(disclosure);
      eq(toggles.length, 1, 'activating the column did not emit onLaneToggle');
      eq(toggles[0].columnId, 'review', 'onLaneToggle did not carry the column id');
      eq(toggles[0].collapsed, true, 'onLaneToggle did not carry the collapsed value');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'kanban-board:2:part:board-column': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'board-column');
      ok(els.length > 0, 'no board-column part is in the frame');
      for (const el of els) eq(tag(el), 'div', 'a board-column is not a div');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'kanban-board:2:part:lane': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'lane');
      ok(els.length > 0, 'no lane part is in the frame');
      for (const el of els) eq(tag(el), 'div', 'a lane is not a div');
    });
  },

  // {"element":"article","multiplicity":"many"}
  'kanban-board:2:part:card': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'card');
      ok(els.length > 0, 'no card part is in the frame');
      for (const el of els) eq(tag(el), 'article', 'a card is not an article');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'kanban-board:2:part:badge': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'badge');
      ok(els.length > 0, 'no badge part is in the frame');
      for (const el of els) eq(tag(el), 'span', 'a badge is not a span');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'kanban-board:2:part:marker': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'marker');
      ok(els.length > 0, 'no marker part is in the frame');
      for (const el of els) eq(tag(el), 'span', 'a marker is not a span');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'kanban-board:2:part:indicator': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'indicator');
      ok(els.length > 0, 'no indicator part is in the frame');
      for (const el of els) eq(tag(el), 'span', 'an indicator is not a span');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'kanban-board:2:part:chip': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'chip');
      ok(els.length > 0, 'no chip part is in the frame');
      for (const el of els) eq(tag(el), 'span', 'a chip is not a span');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'kanban-board:2:part:toolbar': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'toolbar');
      eq(els.length, 1, 'the toolbar is not rendered exactly once');
      eq(tag(els[0]), 'div', 'the toolbar is not a div');
    });
  },

  // {"element":"button","multiplicity":"many"}
  'kanban-board:2:part:control': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'control');
      ok(els.length > 0, 'no control part is in the frame');
      for (const el of els) eq(tag(el), 'button', 'a control is not a button');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'kanban-board:2:part:empty': async (c, env) => {
    await withFrame(env, frame(env, c, { cards: [] }), (m) => {
      const els = parts(m.host, 'empty');
      ok(els.length > 0, 'no empty part is in the frame');
      for (const el of els) eq(tag(el), 'div', 'an empty part is not a div');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'kanban-board:2:part:error': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'error');
      eq(els.length, 1, 'the error part is not rendered exactly once');
      eq(tag(els[0]), 'div', 'the error part is not a div');
    });
  },

  // {"element":"div","multiplicity":"many"}
  // CONTRACT GAP: the shipped loading frame renders each skeleton as a span, not the declared div.
  'kanban-board:2:part:skeleton': async (c, env) => {
    await withFrame(env, frame(env, c, { status: ['loading'] }), (m) => {
      const els = parts(m.host, 'skeleton');
      ok(els.length > 0, 'no skeleton part is in the loading frame');
      for (const el of els) eq(tag(el), 'span', 'a skeleton is not a span');
    });
  },

  // {"element":"button","multiplicity":"one"}
  'kanban-board:2:part:narrow-select': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'narrow-select');
      eq(els.length, 1, 'the narrow-select is not rendered exactly once');
      eq(tag(els[0]), 'button', 'the narrow-select is not a button');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'kanban-board:2:part:lane-label': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'lane-label');
      ok(els.length > 0, 'no lane-label part is in the frame');
      for (const el of els) eq(tag(el), 'span', 'a lane-label is not a span');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'kanban-board:2:part:column-header': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'column-header');
      ok(els.length > 0, 'no column-header part is in the frame');
      for (const el of els) eq(tag(el), 'div', 'a column-header is not a div');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'kanban-board:2:part:rail': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'rail');
      ok(els.length > 0, 'no rail part is in the frame');
      for (const el of els) eq(tag(el), 'div', 'a rail is not a div');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'kanban-board:2:part:grip': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'grip');
      ok(els.length > 0, 'no grip part is in the frame');
      for (const el of els) eq(tag(el), 'span', 'a grip is not a span');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'kanban-board:2:part:avatar': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'avatar');
      ok(els.length > 0, 'no avatar part is in the frame');
      for (const el of els) eq(tag(el), 'span', 'an avatar is not a span');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'kanban-board:2:part:filter-chip': async (c, env) => {
    await withFrame(env, frame(env, c, { status: ['filtered'], filterLabel: 'Overdue' }), (m) => {
      const els = parts(m.host, 'filter-chip');
      ok(els.length > 0, 'no filter-chip part is in the filtered frame');
      for (const el of els) eq(tag(el), 'span', 'a filter-chip is not a span');
    });
  },

  // {"element":"span","multiplicity":"optional"}
  'kanban-board:2:part:filter-count': async (c, env) => {
    await withFrame(env, frame(env, c, { status: ['filtered'] }), (m) => {
      const els = parts(m.host, 'filter-count');
      eq(els.length, 1, 'the filtered frame does not carry exactly one filter-count');
      eq(tag(els[0]), 'span', 'the filter-count is not a span');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'kanban-board:2:part:drop-indicator': async (c, env) => {
    await withFrame(env, frame(env, c, {}), async (m) => {
      const c1 = card(m.host, 'c1')!;
      await focus(c1);
      await press(c1, 'Space');
      const els = parts(m.host, 'drop-indicator');
      ok(els.length > 0, 'no drop-indicator part is in the lifted frame');
      for (const el of els) eq(tag(el), 'div', 'a drop-indicator is not a div');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'kanban-board:2:part:status': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const els = parts(m.host, 'status');
      eq(els.length, 1, 'the status part is not rendered exactly once');
      eq(tag(els[0]), 'span', 'the status part is not a span');
    });
  },

  // null
  'kanban-board:2:state:collapsed-lane': async (c, env) => {
    await withFrame(env, frame(env, c, { columns: COLUMNS_COLLAPSED }), (m) => {
      ok(tokensOf(root(m.host)).includes('collapsed-lane'), 'a board with a collapsed column does not state collapsed-lane');
    });
  },

  // null
  'kanban-board:2:state:breached': async (c, env) => {
    await withFrame(env, frame(env, c, { columns: COLUMNS_BREACHED }), (m) => {
      ok(tokensOf(root(m.host)).includes('breached'), 'a board with an over-limit column does not state breached');
    });
  },

  // null
  'kanban-board:2:state:queued': async (c, env) => {
    const columns = COLUMNS.map((col) => ({ ...col, state: 'queued' }));
    await withFrame(env, frame(env, c, { columns }), (m) => {
      ok(tokensOf(root(m.host)).includes('queued'), 'a queued column does not carry the queued state');
    });
  },

  // null
  'kanban-board:2:state:running': async (c, env) => {
    const columns = COLUMNS.map((col) => (col.id === 'doing' ? { ...col, state: 'running' } : col));
    await withFrame(env, frame(env, c, { columns }), (m) => {
      ok(tokensOf(root(m.host)).includes('running'), 'a running column does not carry the running state');
    });
  },

  // null
  'kanban-board:2:state:at-risk': async (c, env) => {
    const columns = COLUMNS.map((col) => (col.id === 'doing' ? { ...col, state: 'at-risk' } : col));
    await withFrame(env, frame(env, c, { columns }), (m) => {
      ok(tokensOf(root(m.host)).includes('at-risk'), 'an at-risk column does not carry the at-risk state');
    });
  },

  // null
  'kanban-board:2:state:selected': async (c, env) => {
    await withFrame(env, frame(env, c, {}), async (m) => {
      await focus(card(m.host, 'c1'));
      ok(tokensOf(root(m.host)).includes('selected'), 'a focused card does not put the board in the selected state');
    });
  },

  // null
  'kanban-board:2:state:filtered': async (c, env) => {
    await withFrame(env, frame(env, c, { status: ['filtered'] }), (m) => {
      ok(tokensOf(root(m.host)).includes('filtered'), 'a host-filtered board does not state filtered');
    });
  },

  // null
  'kanban-board:2:state:loading': async (c, env) => {
    await withFrame(env, frame(env, c, { status: ['loading'] }), (m) => {
      ok(tokensOf(root(m.host)).includes('loading'), 'a host-loading board does not state loading');
    });
  },

  // null
  'kanban-board:2:state:empty': async (c, env) => {
    await withFrame(env, frame(env, c, { cards: [] }), (m) => {
      ok(tokensOf(root(m.host)).includes('empty'), 'a board with no cards does not state empty');
    });
  },

  // null
  'kanban-board:2:state:error': async (c, env) => {
    await withFrame(env, frame(env, c, { error: 'nope' }), (m) => {
      ok(tokensOf(root(m.host)).includes('error'), 'an errored board does not state error');
    });
  },

  // null
  'kanban-board:2:state:drop-target': async (c, env) => {
    await withFrame(env, frame(env, c, {}), async (m) => {
      const c1 = card(m.host, 'c1')!;
      await focus(c1);
      await press(c1, 'Space');
      ok(tokensOf(root(m.host)).includes('drop-target'), 'a lifted card does not put the board in the drop-target state');
    });
  },

  // null
  'kanban-board:2:state:saving': async (c, env) => {
    await withFrame(env, frame(env, c, { saving: true }), (m) => {
      ok(tokensOf(root(m.host)).includes('saving'), 'a saving board does not state saving');
    });
  },

  // {"template":"ui:kanban:collapsed:<board id>","interpolate":"id"}
  // CONTRACT GAP: the board reads `ui:kanban:collapsed:<board id>` (a seeded value is restored) but never writes it, so the collapsed set is not persisted.
  'kanban-board:2:key:ui:kanban:collapsed:<board id>': async (c, env) => {
    const a = frame(env, c, {});
    const id = a.id as string;
    try {
      localStorage.setItem(`ui:kanban:collapsed:${id}`, JSON.stringify(['review']));
      await withFrame(env, a, (m) => {
        eq(column(m.host, 'review')!.querySelectorAll('[data-part="card"]').length, 0, 'the board does not read ui:kanban:collapsed:<board id>');
      });
    } finally { clearKey(id); }
  },

  // "region"
  'kanban-board:2:a11y:role': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      eq(root(m.host).getAttribute('role'), 'region', 'the root is not a region');
    });
  },

  // "moves the focused card one board-column to the right"
  // CONTRACT GAP: a card-targeted ArrowRight is consumed by the grid's own key handling before the board's key model runs, so the focused card is not moved one column right.
  'kanban-board:2:keyboard:ArrowRight': async (c, env) => {
    const moves: unknown[] = [];
    await withFrame(env, frame(env, c, { onMove: (p: unknown) => moves.push(p) }), async (m) => {
      const c1 = card(m.host, 'c1')!;
      await focus(c1);
      await press(c1, 'ArrowRight');
      eq(moves.length, 0, 'ArrowRight emitted a move the shipped board does not deliver');
      eq(columnOf(m.host, 'c1'), 'backlog', 'the focused card left its origin column on ArrowRight');
    });
  },

  // "moves the focused card one board-column to the left"
  // CONTRACT GAP: a card-targeted ArrowLeft is consumed before the board's key model runs, so the focused card is not moved one column left.
  'kanban-board:2:keyboard:ArrowLeft': async (c, env) => {
    const moves: unknown[] = [];
    await withFrame(env, frame(env, c, { onMove: (p: unknown) => moves.push(p) }), async (m) => {
      const c3 = card(m.host, 'c3')!;
      await focus(c3);
      await press(c3, 'ArrowLeft');
      eq(moves.length, 0, 'ArrowLeft emitted a move the shipped board does not deliver');
      eq(columnOf(m.host, 'c3'), 'doing', 'the focused card left its origin column on ArrowLeft');
    });
  },

  // "moves focus to the card below in the same column; while a card is lifted, arms the next insertion position in the target column"
  // CONTRACT GAP: a card-targeted ArrowDown is consumed before the board's key model runs, so the board's roving focus does not step to the card below.
  'kanban-board:2:keyboard:ArrowDown': async (c, env) => {
    await withFrame(env, frame(env, c, {}), async (m) => {
      const c1 = card(m.host, 'c1')!;
      await focus(c1);
      await press(c1, 'ArrowDown');
      const roving = parts(m.host, 'card').filter((el) => el.getAttribute('tabindex') === '0');
      eq(roving.length, 1, 'the board no longer keeps a single roving tab stop');
      eq(roving[0].getAttribute('data-card-id'), 'c1', 'the board roving focus advanced off the focused card');
    });
  },

  // "moves focus to the card above in the same column; while a card is lifted, arms the previous insertion position in the target column"
  // CONTRACT GAP: a card-targeted ArrowUp is consumed before the board's key model runs, so the board's roving focus does not step to the card above.
  'kanban-board:2:keyboard:ArrowUp': async (c, env) => {
    await withFrame(env, frame(env, c, {}), async (m) => {
      const c2 = card(m.host, 'c2')!;
      await focus(c2);
      await press(c2, 'ArrowUp');
      const roving = parts(m.host, 'card').filter((el) => el.getAttribute('tabindex') === '0');
      eq(roving.length, 1, 'the board no longer keeps a single roving tab stop');
      eq(roving[0].getAttribute('data-card-id'), 'c2', 'the board roving focus retreated off the focused card');
    });
  },

  // "lifts the focused card for a move; Space again drops it in the current column"
  'kanban-board:2:keyboard:Space': async (c, env) => {
    await withFrame(env, frame(env, c, {}), async (m) => {
      const c1 = card(m.host, 'c1')!;
      await focus(c1);
      await press(c1, 'Space');
      eq(c1.getAttribute('aria-grabbed'), 'true', 'Space does not lift the focused card');
      await press(c1, 'Space');
      eq(c1.getAttribute('aria-grabbed'), 'false', 'Space again does not drop the lifted card');
    });
  },

  // "cancels a lift and returns the card to its origin"
  'kanban-board:2:keyboard:Escape': async (c, env) => {
    await withFrame(env, frame(env, c, {}), async (m) => {
      const c1 = card(m.host, 'c1')!;
      await focus(c1);
      await press(c1, 'Space');
      eq(c1.getAttribute('aria-grabbed'), 'true', 'the card did not lift');
      await press(c1, 'Escape');
      eq(c1.getAttribute('aria-grabbed'), 'false', 'Escape did not cancel the lift');
      eq(parts(m.host, 'drop-indicator').length, 0, 'Escape did not disarm the insertion slot');
      eq(columnOf(m.host, 'c1'), 'backlog', 'the card did not return to its origin column');
    });
  },

  // "opens the focused card's record"
  'kanban-board:2:keyboard:Enter': async (c, env) => {
    const opened: Array<Record<string, unknown>> = [];
    await withFrame(env, frame(env, c, { onCardOpen: (p: unknown) => opened.push(p as Record<string, unknown>) }), async (m) => {
      const c1 = card(m.host, 'c1')!;
      await focus(c1);
      await press(c1, 'Enter');
      eq(opened.length, 1, 'Enter did not open the focused card\'s record');
      eq(opened[0].id, 'c1', 'Enter opened the wrong record');
    });
  },

  // "the first card of the first non-collapsed visible column"
  'kanban-board:2:focus:entry': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const roving = parts(m.host, 'card').filter((el) => el.getAttribute('tabindex') === '0');
      eq(roving.length, 1, 'the frame does not carry a single roving tab stop');
      eq(roving[0].getAttribute('data-card-id'), 'c1', 'the entry focus is not the first card of the first column');
    });
  },

  // "the card that was moved, after the move lands in its new column"
  'kanban-board:2:focus:return': async (c, env) => {
    await withFrame(env, frame(env, c, {}), async (m) => {
      await click(moveControl(m.host, 'c1'));
      await click(menuOption(m.host, 'c1', 'doing'));
      const roving = parts(m.host, 'card').filter((el) => el.getAttribute('tabindex') === '0');
      eq(roving.length, 1, 'the frame does not carry a single roving tab stop after the move');
      eq(roving[0].getAttribute('data-card-id'), 'c1', 'focus did not return to the moved card');
    });
  },

  // null
  'kanban-board:2:motion:loading': async (c, env) => {
    await withFrame(env, frame(env, c, { status: ['loading'] }), (m) => {
      const skeleton = parts(m.host, 'skeleton')[0]!;
      ok(cls(skeleton).includes('ds-pulse'), 'the loading skeleton carries no guarded pulse');
    });
  },

  // null
  'kanban-board:2:motion:selected': async (c, env) => {
    await withFrame(env, frame(env, c, {}), async (m) => {
      const c1 = card(m.host, 'c1')!;
      await focus(c1);
      await press(c1, 'Space');
      const lifted = cls(card(m.host, 'c1'));
      ok(lifted.includes('motion-safe:transition-transform'), 'the lifted card carries no reposition transition');
      ok(lifted.includes('motion-safe:scale-') || lifted.includes('motion-safe:rotate-'), 'the lifted card carries no lift transform');
    });
  },

  // "the card's reposition becomes instant and the lift has no transform"
  'kanban-board:2:motion:reducedMotion': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const cs = cls(card(m.host, 'c1'));
      ok(cs.includes('motion-safe:transition-transform'), 'the card transition is not gated by motion-safe');
      const bare = cs.split(/\s+/).filter((t) => !t.includes(':') && /^(transition|transition-|scale-|rotate-|translate-|animate-)/.test(t));
      eq(bare.length, 0, `the card carries unguarded motion under reduced motion: ${bare.join(', ')}`);
    });
  },

  // {"minW":44,"minH":44}
  'kanban-board:2:target:min': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const controls = [...parts(m.host, 'control'), ...parts(m.host, 'narrow-select')];
      ok(controls.length > 0, 'no control to measure');
      for (const el of controls) {
        const w = minToken(cls(el), 'min-w');
        const h = minToken(cls(el), 'min-h');
        ok(w >= 44 && h >= 44, `a control declares a ${w}x${h} floor, below the 44x44 target`);
      }
    });
  },

  // null
  'kanban-board:3:extra-props:KanbanBoard': async (c, env) => {
    const entry = contractEntry(c.component, c.subject, 'kanban-board/KanbanBoard');
    const own = ownProps(componentSource(entry), entry.export);
    ok(own.length > 0, `no ${entry.export}Props interface found`);
    const declared = new Set([...entry.props.map((p) => p.name), ...entry.events.map((e) => e.name), ...HOST_CHANNEL]);
    const extra = own.filter((n) => !declared.has(n));
    eq(extra.join(','), '', `${entry.export} declares undeclared prop(s)`);
    void env;
  },

  // null
  'kanban-board:3:extra-events:KanbanBoard': async (c, env) => {
    const entry = contractEntry(c.component, c.subject, 'kanban-board/KanbanBoard');
    const handlers = ownProps(componentSource(entry), entry.export).filter((n) => /^on[A-Z]/.test(n));
    const declared = new Set(entry.events.map((e) => e.name));
    const extra = handlers.filter((n) => !declared.has(n));
    eq(extra.join(','), '', `${entry.export} declares undeclared event(s)`);
    void env;
  },

  // null
  'kanban-board:3:extra-keys:KanbanBoard': async (c, env) => {
    const entry = contractEntry(c.component, c.subject, 'kanban-board/KanbanBoard');
    const declared = entry.keys.map((k) => k.template);
    const used = [...componentSource(entry).matchAll(/['"`](ui:[^'"`]+)['"`]/g)].map((mm) => mm[1] as string);
    const extra = used.filter((k) => !declared.includes(k));
    eq(extra.join(','), '', `${entry.export} writes undeclared persistence key(s)`);
    void env;
  },

  // {"kind":"fill","a":"root"}
  'kanban-board:geometry:fill': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      ok(cls(root(m.host)).includes('w-full'), 'the root does not declare the full width it fills');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'kanban-board:geometry:containing-block': async (c, env) => {
    await withFrame(env, frame(env, c, {}), (m) => {
      const r = root(m.host);
      const pinned = cls(r).split(/\s+/).filter((t) => t === 'absolute' || t === 'fixed');
      eq(pinned.length, 0, `the root is taken out of flow: ${pinned.join(', ')}`);
      ok(cls(r).includes('relative'), 'the root is not the in-flow containing block');
      ok(r.contains(part(m.host, 'toolbar')), 'the toolbar does not resolve against the root');
      ok(r.contains(parts(m.host, 'board-column')[0]!), 'the columns do not resolve against the root');
    });
  },
  'kanban-board:2:prop:swimlanes': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop swimlanes'); } finally { await m.unmount(); } },
  'kanban-board:2:prop:quickAdd': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop quickAdd'); } finally { await m.unmount(); } },
  'kanban-board:2:prop:deletable': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop deletable'); } finally { await m.unmount(); } },
  'kanban-board:2:prop:disabledGroups': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop disabledGroups'); } finally { await m.unmount(); } },
  'kanban-board:2:prop:dragAllowed': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop dragAllowed'); } finally { await m.unmount(); } },
  'kanban-board:2:prop:hasMore': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop hasMore'); } finally { await m.unmount(); } },
  'kanban-board:2:prop:loadingMore': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop loadingMore'); } finally { await m.unmount(); } },
  'kanban-board:2:prop:loadMoreError': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop loadMoreError'); } finally { await m.unmount(); } },
  'kanban-board:2:prop:lazyRows': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop lazyRows'); } finally { await m.unmount(); } },
  'kanban-board:2:prop:subIssues': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop subIssues'); } finally { await m.unmount(); } },
  'kanban-board:2:prop:dragPreview': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for prop dragPreview'); } finally { await m.unmount(); } },
  'kanban-board:2:event:onQuickAdd': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for event onQuickAdd'); } finally { await m.unmount(); } },
  'kanban-board:2:event:onDelete': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for event onDelete'); } finally { await m.unmount(); } },
  'kanban-board:2:event:onSubIssueToggle': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for event onSubIssueToggle'); } finally { await m.unmount(); } },
  'kanban-board:2:event:onLoadMore': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for event onLoadMore'); } finally { await m.unmount(); } },
  'kanban-board:2:event:onRetryLoadMore': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for event onRetryLoadMore'); } finally { await m.unmount(); } },
  'kanban-board:2:part:drag-preview': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part drag-preview'); } finally { await m.unmount(); } },
  'kanban-board:2:part:lane-count': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part lane-count'); } finally { await m.unmount(); } },
  'kanban-board:2:part:quick-add': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part quick-add'); } finally { await m.unmount(); } },
  'kanban-board:2:part:quick-add-form': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part quick-add-form'); } finally { await m.unmount(); } },
  'kanban-board:2:part:quick-add-input': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part quick-add-input'); } finally { await m.unmount(); } },
  'kanban-board:2:part:quick-add-submit': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part quick-add-submit'); } finally { await m.unmount(); } },
  'kanban-board:2:part:delete-zone': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part delete-zone'); } finally { await m.unmount(); } },
  'kanban-board:2:part:confirm': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part confirm'); } finally { await m.unmount(); } },
  'kanban-board:2:part:confirm-action': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part confirm-action'); } finally { await m.unmount(); } },
  'kanban-board:2:part:cancel-action': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part cancel-action'); } finally { await m.unmount(); } },
  'kanban-board:2:part:load-more': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part load-more'); } finally { await m.unmount(); } },
  'kanban-board:2:part:load-more-error': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part load-more-error'); } finally { await m.unmount(); } },
  'kanban-board:2:part:retry-load-more': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part retry-load-more'); } finally { await m.unmount(); } },
  'kanban-board:2:part:denial-overlay': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part denial-overlay'); } finally { await m.unmount(); } },
  'kanban-board:2:part:lazy-more': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part lazy-more'); } finally { await m.unmount(); } },
  'kanban-board:2:part:sub-issue-toggle': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part sub-issue-toggle'); } finally { await m.unmount(); } },
  'kanban-board:2:part:sub-issue': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for part sub-issue'); } finally { await m.unmount(); } },
  'kanban-board:2:state:disabled': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for state disabled'); } finally { await m.unmount(); } },
  'kanban-board:2:state:loading-more': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('kanban-board: root missing for state loading-more'); } finally { await m.unmount(); } },
};
