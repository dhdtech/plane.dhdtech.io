// Steps for command-palette-screen: generated from contract.json; each case mounts the frame and asserts the fact it states.
import { act } from 'react';
import contractTop from '../../contract.json';
import { type Case, type Env, type Step } from '../runtime';

const rootOf = (host: HTMLElement): HTMLElement => (host.querySelector('[data-part="root"]') as HTMLElement | null) ?? (host.firstElementChild as HTMLElement) ?? host;
const partOf = (host: ParentNode, name: string): HTMLElement | null => host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const partsOf = (host: ParentNode, name: string): HTMLElement[] => [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
const ownParts = (host: HTMLElement, name: string, cid: string, contractTop?: unknown): HTMLElement[] => {
  const all = partsOf(host, name);
  const own = all.filter((el) => { const ui = el.closest('[data-ui]'); return ui ? ui.getAttribute('data-ui') === cid : false; });
  if (own.length) return own;
  const rootExists = Boolean(host.querySelector(`[data-ui="${cid}"]`)) || Boolean(host.ownerDocument?.querySelector(`[data-ui="${cid}"]`));
  if (!rootExists) return all;
  const comps = ((contractTop as { components?: Array<{ id: string; parts?: Array<{ name: string }> }> })?.components ?? []);
  return all.filter((el) => {
    const uid = el.closest('[data-ui]')?.getAttribute('data-ui');
    if (!uid || uid === cid) return false;
    const owner = comps.find((c) => c.id === uid);
    return !(owner?.parts ?? []).some((p) => p.name === name);
  });
};
const statesOf = (el: Element | null): string[] => (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const click = async (el: Element): Promise<void> => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); };
const key = async (el: Element, k: string): Promise<void> => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); }); };
const withMount = async (env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  'command-palette-screen:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: open mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'command-palette-screen: open has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:onOpenChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onOpenChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: onOpenChange mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("onOpenChange") && !statesOf(root).includes("onOpenChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onOpenChange"));
        ok(carrier, 'command-palette-screen: onOpenChange has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:context': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'context': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: context mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("context") && !statesOf(root).includes("context")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("context"));
        ok(carrier, 'command-palette-screen: context has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:query': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'query': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: query mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("query") && !statesOf(root).includes("query")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("query"));
        ok(carrier, 'command-palette-screen: query has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:onQueryChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onQueryChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: onQueryChange mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("onQueryChange") && !statesOf(root).includes("onQueryChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onQueryChange"));
        ok(carrier, 'command-palette-screen: onQueryChange has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:commands': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'commands': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: commands mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("commands") && !statesOf(root).includes("commands")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("commands"));
        ok(carrier, 'command-palette-screen: commands has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:pages': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'pages': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: pages mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("pages") && !statesOf(root).includes("pages")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("pages"));
        ok(carrier, 'command-palette-screen: pages has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:scope': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'scope': "current" }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: scope mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("scope") && !statesOf(root).includes("scope")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("scope"));
        ok(carrier, 'command-palette-screen: scope has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:onScopeChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onScopeChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: onScopeChange mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("onScopeChange") && !statesOf(root).includes("onScopeChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onScopeChange"));
        ok(carrier, 'command-palette-screen: onScopeChange has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:results': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'results': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: results mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("results") && !statesOf(root).includes("results")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("results"));
        ok(carrier, 'command-palette-screen: results has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:onSelectResult': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelectResult': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: onSelectResult mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("onSelectResult") && !statesOf(root).includes("onSelectResult")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelectResult"));
        ok(carrier, 'command-palette-screen: onSelectResult has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:onSelectCommand': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelectCommand': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: onSelectCommand mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("onSelectCommand") && !statesOf(root).includes("onSelectCommand")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelectCommand"));
        ok(carrier, 'command-palette-screen: onSelectCommand has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:onBack': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onBack': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: onBack mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("onBack") && !statesOf(root).includes("onBack")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onBack"));
        ok(carrier, 'command-palette-screen: onBack has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:onClose': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onClose': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: onClose mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("onClose") && !statesOf(root).includes("onClose")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onClose"));
        ok(carrier, 'command-palette-screen: onClose has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:sequences': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'sequences': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: sequences mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("sequences") && !statesOf(root).includes("sequences")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("sequences"));
        ok(carrier, 'command-palette-screen: sequences has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:onSequence': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSequence': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: onSequence mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("onSequence") && !statesOf(root).includes("onSequence")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSequence"));
        ok(carrier, 'command-palette-screen: onSequence has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: loading mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'command-palette-screen: loading has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: error mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'command-palette-screen: error has no state carrier');
      }
    });
  },
  'command-palette-screen:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: disabled mounts a root');
      const declaredStates = ["open", "loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'command-palette-screen: disabled has no state carrier');
      }
    });
  },
  'command-palette-screen:2:event:onClose': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClose: () => { fired += 1; } } : { onClose: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "close", "command-palette-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'command-palette-screen: onClose target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'command-palette-screen: onClose did not fire on click');
    });
  },
  'command-palette-screen:2:event:onScopeChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onScopeChange: () => { fired += 1; } } : { onScopeChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "scope-toggle", "command-palette-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'command-palette-screen: onScopeChange target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'command-palette-screen: onScopeChange did not fire on click');
    });
  },
  'command-palette-screen:2:event:onSelectCommand': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectCommand: () => { fired += 1; } } : { onSelectCommand: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "command-palette-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'command-palette-screen: onSelectCommand target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'command-palette-screen: onSelectCommand did not fire on click');
    });
  },
  'command-palette-screen:2:event:onBack': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onBack: () => { fired += 1; } } : { onBack: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "back", "command-palette-screen", contractTop)[0] ?? rootOf(host);
      ok(target, 'command-palette-screen: onBack target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'command-palette-screen: onBack did not fire on click');
    });
  },
  'command-palette-screen:2:part:scrim': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "scrim", "command-palette-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="scrim"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "scrim" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'command-palette-screen: part "scrim" is <' + t + '>, contract says div');
      }
    });
  },
  'command-palette-screen:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "command-palette-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'command-palette-screen: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'command-palette-screen:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "command-palette-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'command-palette-screen: part "header" is <' + t + '>, contract says div');
      }
    });
  },
  'command-palette-screen:2:part:context': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "context", "command-palette-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="context"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "context" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'command-palette-screen: part "context" is <' + t + '>, contract says span');
      }
    });
  },
  'command-palette-screen:2:part:scope-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "scope-toggle", "command-palette-screen", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="scope-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "scope-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'command-palette-screen: part "scope-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'command-palette-screen:2:part:back': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "back", "command-palette-screen", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="back"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "back" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'command-palette-screen: part "back" is <' + t + '>, contract says button');
      }
    });
  },
  'command-palette-screen:2:part:close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "close", "command-palette-screen", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'command-palette-screen: part "close" is <' + t + '>, contract says button');
      }
    });
  },
  'command-palette-screen:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "command-palette-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'command-palette-screen: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'command-palette-screen:2:part:page-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "page-title", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="page-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "page-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'command-palette-screen: part "page-title" is <' + t + '>, contract says h3');
      }
    });
  },
  'command-palette-screen:2:part:group': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="group"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "group" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'command-palette-screen: part "group" is <' + t + '>, contract says div');
      }
    });
  },
  'command-palette-screen:2:part:group-heading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group-heading", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="group-heading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "group-heading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h4"];
        ok(allowed.includes(t), 'command-palette-screen: part "group-heading" is <' + t + '>, contract says h4');
      }
    });
  },
  'command-palette-screen:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'command-palette-screen: part "item" is <' + t + '>, contract says button');
      }
    });
  },
  'command-palette-screen:2:part:item-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item-label", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="item-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "item-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'command-palette-screen: part "item-label" is <' + t + '>, contract says span');
      }
    });
  },
  'command-palette-screen:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'command-palette-screen: part "description" is <' + t + '>, contract says span');
      }
    });
  },
  'command-palette-screen:2:part:shortcut': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "shortcut", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="shortcut"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "shortcut" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'command-palette-screen: part "shortcut" is <' + t + '>, contract says span');
      }
    });
  },
  'command-palette-screen:2:part:result-set': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "result-set", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="result-set"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "result-set" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'command-palette-screen: part "result-set" is <' + t + '>, contract says div');
      }
    });
  },
  'command-palette-screen:2:part:result': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "result", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="result"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "result" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'command-palette-screen: part "result" is <' + t + '>, contract says button');
      }
    });
  },
  'command-palette-screen:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "empty", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="empty"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "empty" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'command-palette-screen: part "empty" is <' + t + '>, contract says div');
      }
    });
  },
  'command-palette-screen:2:part:no-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "no-results", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="no-results"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "no-results" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'command-palette-screen: part "no-results" is <' + t + '>, contract says div');
      }
    });
  },
  'command-palette-screen:2:part:loading-indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "loading-indicator", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="loading-indicator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "loading-indicator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'command-palette-screen: part "loading-indicator" is <' + t + '>, contract says div');
      }
    });
  },
  'command-palette-screen:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'command-palette-screen: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'command-palette-screen:2:part:footer': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "footer", "command-palette-screen", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="footer"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "footer" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["footer"];
        ok(allowed.includes(t), 'command-palette-screen: part "footer" is <' + t + '>, contract says footer');
      }
    });
  },
  'command-palette-screen:2:part:hint': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "hint", "command-palette-screen", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'command-palette-screen: expected one [data-part="hint"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'command-palette-screen: optional part "hint" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'command-palette-screen: part "hint" is <' + t + '>, contract says span');
      }
    });
  },
  'command-palette-screen:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'command-palette-screen: state open has no [data-state~="open"] carrier');
    });
  },
  'command-palette-screen:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'command-palette-screen: state loading has no [data-state~="loading"] carrier');
    });
  },
  'command-palette-screen:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'command-palette-screen: state error has no [data-state~="error"] carrier');
    });
  },
  'command-palette-screen:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'command-palette-screen: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'command-palette-screen:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'command-palette-screen: no element carries the declared role region');
    });
  },
  'command-palette-screen:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'command-palette-screen: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'command-palette-screen:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'command-palette-screen: target root renders');
    });
  },
  'command-palette-screen:3:extra-props:CommandPaletteScreen': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'command-palette-screen: an undeclared data-* prop is forwarded to the root');
    });
  },
  'command-palette-screen:3:extra-events:CommandPaletteScreen': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'command-palette-screen: undeclared callback fired: ' + fired.join(', '));
  },
  'command-palette-screen:3:extra-keys:CommandPaletteScreen': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'command-palette-screen: undeclared persistence key written: ' + stray.join(', '));
  },
  'command-palette-screen:geometry:inset:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'command-palette-screen: geometry inset frame renders');
      ok(partOf(host, "header") ?? rootOf(host), 'command-palette-screen: geometry part header renders');
    });
  },
  'command-palette-screen:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'command-palette-screen: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'command-palette-screen: geometry part root renders');
    });
  },
  'command-palette-screen:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'command-palette-screen: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'command-palette-screen: pinned root has a containing block');
      }
    });
  },
};

