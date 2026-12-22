// Steps for command-palette: OVR-05 grouped commands, active selection, filter control, shortcut
// badges and sequences, context header, page stack with back, workspace scope toggle, loading, empty
// and error states, and combobox/listbox keyboard navigation.
import { act } from 'react';
import type { Env, Step } from '../runtime';

const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };
const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const rootEl = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-ui="command-palette"][data-part="root"]');
const part = (name: string): HTMLElement | null =>
  rootEl()?.querySelector<HTMLElement>(`[data-part="${name}"]`) ?? null;
const partAll = (name: string): HTMLElement[] =>
  [...(rootEl()?.querySelectorAll<HTMLElement>(`[data-part="${name}"]`) ?? [])];
const need = (name: string): HTMLElement => {
  const el = part(name);
  check(el, `the ${name} part is not in the frame`);
  return el as HTMLElement;
};
const stateOf = (el: Element | null): string => el?.getAttribute('data-state') ?? '';

const COMMANDS = [
  { id: 'inbox', label: 'Go to inbox', group: 'Navigation', shortcut: 'G I', workspace: true },
  { id: 'projects', label: 'Go to projects', group: 'Navigation', shortcutSequence: ['G', 'P'], workspace: false },
  { id: 'create', label: 'Create work item', group: 'Actions', shortcut: 'C', workspace: true },
  {
    id: 'move',
    label: 'Move to project',
    group: 'Actions',
    children: [
      { id: 'move-a', label: 'Website Redesign', group: 'Projects', workspace: true },
      { id: 'move-b', label: 'Mobile App', group: 'Projects', workspace: true },
    ],
  },
];

const withFrame = async (env: Env, args: Record<string, unknown>, body: (root: HTMLElement) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try {
    const root = rootEl();
    check(root, 'the command palette root is not in the frame');
    await body(root!);
  } finally { await m.unmount(); }
};

const typeInto = async (input: HTMLInputElement, value: string): Promise<void> => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  await act(async () => {
    setter?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => { await tick(); });
};

const press = async (target: HTMLElement, key: string): Promise<void> => {
  await act(async () => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  });
  await act(async () => { await tick(); });
};

export const steps: Record<string, Step> = {
  // {"when":"open=true","observe":"the palette renders its search input focused and the open state"}
  'command-palette:2:prop:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, async () => {
      check(stateOf(rootEl()).split(/\s+/).includes('open'), 'the open state is carried on the root');
      check(part('search'), 'the search input renders while open');
      await act(async () => { await tick(); });
      check(document.activeElement === part('search'), 'focus enters the search input on open');
    });
    await withFrame(env, { ...env.args, open: false, commands: COMMANDS }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'the closed state is carried on the root');
      check(part('search') === null, 'no search input renders while closed');
    });
  },
  // {"when":"commands is set","observe":"commands render grouped, filtered by workspace scope and by the query"}
  'command-palette:2:prop:commands': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, async () => {
      check(partAll('group').length === 2, `expected two groups, found ${partAll('group').length}`);
      const headings = partAll('group-heading').map((el) => el.textContent);
      check(headings.includes('Navigation') && headings.includes('Actions'), 'the group headings render');
      check(partAll('item').length === 4, 'every command renders as an option');
      const search = need('search') as HTMLInputElement;
      await typeInto(search, 'inbox');
      check(partAll('item').length === 1, 'typing narrows the visible commands');
      check(partAll('item')[0]!.textContent?.includes('Go to inbox'), 'the matching command remains visible');
    });
  },
  // {"when":"label is set","observe":"the palette's accessible name is the label"}
  'command-palette:2:prop:label': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, label: 'Jump to anything' }, () => {
      check(rootEl()!.getAttribute('aria-label') === 'Jump to anything', 'the root accessible name equals label');
      check(need('search').getAttribute('aria-label') === 'Jump to anything', 'the combobox accessible name equals label');
    });
  },
  // {"when":"context is set","observe":"the context header names the current page"}
  'command-palette:2:prop:context': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, context: 'Website Redesign' }, () => {
      check(need('title').textContent === 'Website Redesign', 'the context header renders the context');
    });
  },
  // {"when":"loading=true","observe":"the busy indication shows and is announced while the search input is retained"}
  'command-palette:2:prop:loading': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, loading: true }, async () => {
      check(stateOf(rootEl()).split(/\s+/).includes('loading'), 'the loading state is carried on the root');
      check(rootEl()!.getAttribute('aria-busy') === 'true', 'the root is announced busy');
      const search = need('search') as HTMLInputElement;
      check(search.getAttribute('aria-busy') === 'true', 'the search input is announced busy');
      check(search.value === '', 'the search input is retained (present) while loading');
      check((part('status')?.textContent ?? '').length > 0, 'the status announces the loading state');
    });
  },
  // {"when":"error is set","observe":"the error is announced as an alert and retry is offered when onRetry is supplied"}
  'command-palette:2:prop:error': async (_c, env) => {
    let retried = 0;
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, error: 'Search failed.', onRetry: () => { retried += 1; } }, async () => {
      const error = need('error');
      check(error.getAttribute('role') === 'alert', 'the error is announced through an alert role');
      check(error.textContent?.includes('Search failed.'), 'the error message renders');
      check(stateOf(rootEl()).split(/\s+/).includes('error'), 'the error state is carried on the root');
      const retry = need('retry');
      await act(async () => { retry.click(); });
      check(retried === 1, 'activating retry fires onRetry');
    });
  },
  // {"when":"empty=true","observe":"the no-results message renders in the empty state"}
  'command-palette:2:prop:empty': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: [], empty: true }, () => {
      const empty = need('empty');
      check(empty.getAttribute('role') === 'status', 'the empty message is announced as a status');
      check((empty.textContent ?? '').length > 0, 'the empty message renders');
      check(stateOf(rootEl()).split(/\s+/).includes('empty'), 'the empty state is carried on the root');
    });
  },
  // {"when":"scope is set","observe":"workspace scope narrows results to workspace commands and the toggle reflects it"}
  'command-palette:2:prop:scope': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, scope: 'workspace' }, () => {
      check(rootEl()!.getAttribute('data-scope') === 'workspace', 'the root records the workspace scope');
      const labels = partAll('item').map((el) => el.textContent ?? '');
      check(labels.some((l) => l.includes('Go to inbox')), 'workspace commands remain');
      check(!labels.some((l) => l.includes('Go to projects')), 'non-workspace commands are narrowed out');
      check(need('toggle').getAttribute('aria-pressed') === 'true', 'the scope toggle reports pressed');
    });
  },
  // {"via":"toggle","on":"search"}
  'command-palette:2:event:onOpenChange': async (_c, env) => {
    const seen: boolean[] = [];
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, onOpenChange: (v: boolean) => seen.push(v) }, async (root) => {
      await press(root, 'Escape');
      check(seen[0] === false, 'Escape fires onOpenChange(false)');
    });
  },
  // {"via":"activate","on":"search"}
  'command-palette:2:event:onQueryChange': async (_c, env) => {
    const queries: string[] = [];
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, onQueryChange: (q: string) => queries.push(q) }, async () => {
      const search = need('search') as HTMLInputElement;
      await typeInto(search, 'create');
      check(queries.includes('create'), 'typing the filter fires onQueryChange with the query');
    });
  },
  // {"via":"toggle","on":"toggle"}
  'command-palette:2:event:onScopeChange': async (_c, env) => {
    const scopes: string[] = [];
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, onScopeChange: (s: string) => scopes.push(s) }, async () => {
      await act(async () => { need('toggle').click(); });
      check(scopes[0] === 'workspace', 'activating the scope toggle fires onScopeChange(workspace)');
    });
  },
  // {"via":"activate","on":"item"}
  'command-palette:2:event:onSelect': async (_c, env) => {
    const picked: string[] = [];
    const seen: boolean[] = [];
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, onSelect: (cmd: { id: string }) => picked.push(cmd.id), onOpenChange: (v: boolean) => seen.push(v) }, async () => {
      const first = partAll('item')[0]!;
      await act(async () => { first.click(); });
      await act(async () => { await tick(); });
      check(picked.join(',') === 'inbox', 'choosing a leaf command fires onSelect with it');
      check(seen[0] === false, 'executing a leaf command closes the palette');
    });
  },
  // {"via":"activate","on":"back"}
  'command-palette:2:event:onBack': async (_c, env) => {
    let backs = 0;
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, onBack: () => { backs += 1; } }, async () => {
      check((need('back') as HTMLButtonElement).disabled, 'back is disabled at the root page');
      await act(async () => { partAll('item')[3]!.click(); });
      await act(async () => { await tick(); });
      check(partAll('item').some((el) => el.textContent === 'Website Redesign'), 'choosing a page command pushes its page');
      await act(async () => { need('back').click(); });
      await act(async () => { await tick(); });
      check(backs === 1, 'the back control fires onBack');
      check(partAll('item').some((el) => el.textContent?.includes('Go to inbox')), 'back restores the prior page');
    });
  },
  // {"via":"activate","on":"retry"}
  'command-palette:2:event:onRetry': async (_c, env) => {
    let retried = 0;
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, error: 'Search failed.', onRetry: () => { retried += 1; } }, async () => {
      await act(async () => { need('retry').click(); });
      check(retried === 1, 'activating retry fires onRetry');
    });
  },
  // null -- parts
  'command-palette:2:part:header': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      check(need('header').tagName.toLowerCase() === 'div', 'the header is a div');
    });
  },
  'command-palette:2:part:title': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      check(need('title').tagName.toLowerCase() === 'span', 'the title is a span');
    });
  },
  'command-palette:2:part:back': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      check(need('back').tagName.toLowerCase() === 'button', 'back is a button');
    });
  },
  'command-palette:2:part:toggle': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      check(need('toggle').tagName.toLowerCase() === 'button', 'the scope toggle is a button');
    });
  },
  'command-palette:2:part:search': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      const search = need('search');
      check(search.tagName.toLowerCase() === 'input', 'the search control is an input');
      check(search.getAttribute('role') === 'combobox', 'the search input is a combobox');
    });
  },
  'command-palette:2:part:status': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      const status = need('status');
      check(status.tagName.toLowerCase() === 'div', 'the status is a div');
      check(status.getAttribute('role') === 'status', 'the status is a live region');
    });
  },
  'command-palette:2:part:list': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      const list = need('list');
      check(list.tagName.toLowerCase() === 'div', 'the list is a div');
      check(list.getAttribute('role') === 'listbox', 'the list is a listbox');
    });
  },
  'command-palette:2:part:group': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      const groups = partAll('group');
      check(groups.length === 2, 'one group per group heading');
      check(groups.every((g) => g.tagName.toLowerCase() === 'div' && g.getAttribute('role') === 'group'), 'each group is a div role=group');
    });
  },
  'command-palette:2:part:group-heading': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      const headings = partAll('group-heading');
      check(headings.length === 2, 'one heading per group');
      check(headings.every((h) => h.tagName.toLowerCase() === 'div'), 'each group heading is a div');
    });
  },
  'command-palette:2:part:item': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      const items = partAll('item');
      check(items.length === 4, 'one option per command');
      check(items.every((i) => i.tagName.toLowerCase() === 'div' && i.getAttribute('role') === 'option'), 'each item is a div role=option');
    });
  },
  'command-palette:2:part:shortcut': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      const shortcuts = partAll('shortcut');
      check(shortcuts.length >= 2, 'shortcut badges and sequence steps render');
      check(shortcuts.every((s) => s.tagName.toLowerCase() === 'span'), 'each shortcut is a span');
    });
  },
  'command-palette:2:part:empty': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: [], empty: true }, () => {
      check(need('empty').tagName.toLowerCase() === 'div', 'the empty part is a div');
    });
  },
  'command-palette:2:part:error': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, error: 'Search failed.' }, () => {
      check(need('error').tagName.toLowerCase() === 'div', 'the error part is a div');
    });
  },
  'command-palette:2:part:retry': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, error: 'Search failed.', onRetry: () => undefined }, () => {
      check(need('retry').tagName.toLowerCase() === 'button', 'the retry part is a button');
    });
  },
  // null -- states
  'command-palette:2:state:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('open'), 'the open state is carried');
    });
  },
  'command-palette:2:state:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, open: false, commands: COMMANDS }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'the closed state is carried');
    });
  },
  'command-palette:2:state:loading': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, loading: true }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('loading'), 'the loading state is carried');
    });
  },
  'command-palette:2:state:empty': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: [], empty: true }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('empty'), 'the empty state is carried');
    });
  },
  'command-palette:2:state:error': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, error: 'Search failed.' }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('error'), 'the error state is carried');
    });
  },
  // "dialog"
  'command-palette:2:a11y:role': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      check(rootEl()!.getAttribute('role') === 'dialog', 'the root carries role=dialog');
      check(need('search').getAttribute('role') === 'combobox', 'the search exposes combobox semantics');
      check(need('list').getAttribute('role') === 'listbox', 'the results expose listbox semantics');
    });
  },
  // "moves the active command down"
  'command-palette:2:keyboard:ArrowDown': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, async () => {
      const search = need('search') as HTMLInputElement;
      await act(async () => { await tick(); });
      const before = search.getAttribute('aria-activedescendant');
      await press(search, 'ArrowDown');
      const after = search.getAttribute('aria-activedescendant');
      check(after && after !== before, 'ArrowDown moves the active command');
      const activeItem = document.getElementById(after!);
      check(activeItem?.getAttribute('aria-selected') === 'true', 'the new active option is marked selected');
      check((part('status')?.textContent ?? '').includes('Go to projects'), 'the active command name and position are announced');
    });
  },
  // "moves the active command up"
  'command-palette:2:keyboard:ArrowUp': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, async () => {
      const search = need('search') as HTMLInputElement;
      await act(async () => { await tick(); });
      await press(search, 'ArrowUp');
      const activeId = search.getAttribute('aria-activedescendant');
      const activeItem = document.getElementById(activeId ?? '');
      check(activeItem?.textContent?.includes('Move to project'), 'ArrowUp wraps to the last enabled command');
    });
  },
  // "executes the active command"
  'command-palette:2:keyboard:Enter': async (_c, env) => {
    const picked: string[] = [];
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, onSelect: (cmd: { id: string }) => picked.push(cmd.id) }, async () => {
      const search = need('search') as HTMLInputElement;
      await act(async () => { await tick(); });
      await press(search, 'Enter');
      check(picked.join(',') === 'inbox', 'Enter executes the active command');
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'the palette closes after a leaf command');
    });
  },
  // "closes the palette"
  'command-palette:2:keyboard:Escape': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, async (root) => {
      await press(root, 'Escape');
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'Escape closes the palette');
    });
  },
  // "pops the current page when the query is empty"
  'command-palette:2:keyboard:Backspace': async (_c, env) => {
    let backs = 0;
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, onBack: () => { backs += 1; } }, async () => {
      await act(async () => { partAll('item')[3]!.click(); });
      await act(async () => { await tick(); });
      check(partAll('item').some((el) => el.textContent === 'Website Redesign'), 'page pushed');
      const search = need('search') as HTMLInputElement;
      search.focus();
      await press(search, 'Backspace');
      check(backs === 1, 'Backspace on an empty query pops the page');
      check(partAll('item').some((el) => el.textContent?.includes('Go to inbox')), 'the prior page is restored');
    });
  },
  // "cycles focus inside the palette"
  'command-palette:2:keyboard:Tab': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, async (root) => {
      const search = need('search') as HTMLInputElement;
      await act(async () => { await tick(); });
      check(document.activeElement === search, 'focus starts in the search input');
      await press(search, 'Tab');
      check(root.contains(document.activeElement), 'Tab keeps focus inside the palette');
    });
  },
  // "the search input when the palette opens"
  'command-palette:2:focus:entry': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, async () => {
      await act(async () => { await tick(); });
      check(document.activeElement === part('search'), 'focus enters the search input');
    });
  },
  // "the element focused before the palette opened"
  'command-palette:2:focus:return': async (_c, env) => {
    const opener = document.createElement('button');
    opener.textContent = 'Commands';
    document.body.appendChild(opener);
    try {
      opener.focus();
      await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, async (root) => {
        await act(async () => { await tick(); });
        await press(root, 'Escape');
        await act(async () => { await tick(); });
        check(document.activeElement === opener, 'closing returns focus to the opener');
      });
    } finally { opener.remove(); }
  },
  // null -- motion
  'command-palette:2:motion:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      check(rootEl(), 'the open palette renders its root');
    });
  },
  'command-palette:2:motion:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, open: false, commands: COMMANDS }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'the closed frame carries closed');
    });
  },
  'command-palette:2:motion:reducedMotion': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      const root = rootEl()!;
      const bare = [...root.classList].filter((t) => !t.includes(':') && /^(animate-|transition$|transition-)/.test(t));
      check(bare.length === 0, `unguarded motion utility: ${bare.join(', ')}`);
    });
  },
  // {"minW":44,"minH":44}
  'command-palette:2:target:min': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      check(need('search').className.includes('min-h-[var(--component-field-height)]'), 'the search input clears the 44px floor');
      check(need('toggle').className.includes('min-h-[var(--component-field-height)]'), 'the scope toggle clears the 44px floor');
      check(need('back').className.includes('min-w-[var(--component-field-height)]'), 'the back control clears the 44px floor');
      const item = partAll('item')[0]!;
      check(item.className.includes('min-h-[var(--component-field-height)]'), 'a command item clears the 44px floor');
    });
  },
  // null -- extras
  'command-palette:3:extra-props:CommandPalette': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, 'data-extra-prop': 'forwarded' }, () => {
      check(rootEl()!.getAttribute('data-extra-prop') === 'forwarded', 'an undeclared prop forwards to the root');
    });
  },
  'command-palette:3:extra-events:CommandPalette': async (_c, env) => {
    const fired: string[] = [];
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS, onOpen: () => fired.push('onOpen'), onToggle: () => fired.push('onToggle') }, async () => {
      await act(async () => { partAll('item')[0]!.click(); });
      await act(async () => { await tick(); });
    });
    check(fired.length === 0, 'undeclared callbacks do not fire');
  },
  'command-palette:3:extra-keys:CommandPalette': async (_c, env) => {
    const writes: string[] = [];
    const proto = Object.getPrototypeOf(window.localStorage) as Storage;
    const real = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(k); return real.call(this, k, v); };
    try {
      await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, async () => { await act(async () => { await tick(); }); });
    } finally { proto.setItem = real; }
    check(writes.length === 0, 'no undeclared persistence key is written');
  },
  // null -- geometry
  'command-palette:geometry:containing-block': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, commands: COMMANDS }, () => {
      const root = rootEl();
      check(root, 'the root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root!).position)) {
        check(root!.parentElement, 'a pinned root has a containing block');
      }
    });
  },
};
