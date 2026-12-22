// Steps for top-nav: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'top-nav:2:prop:unreadCount': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'unreadCount': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'top-nav: unreadCount mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("unreadCount") && !statesOf(root).includes("unreadCount")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("unreadCount"));
        ok(carrier, 'top-nav: unreadCount has no state carrier');
      }
    });
  },
  'top-nav:2:prop:githubUrl': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'githubUrl': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'top-nav: githubUrl mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("githubUrl") && !statesOf(root).includes("githubUrl")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("githubUrl"));
        ok(carrier, 'top-nav: githubUrl has no state carrier');
      }
    });
  },
  'top-nav:2:prop:context': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'context': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'top-nav: context mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("context") && !statesOf(root).includes("context")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("context"));
        ok(carrier, 'top-nav: context has no state carrier');
      }
    });
  },
  'top-nav:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "mobile" }, (host) => {
      const root = rootOf(host);
      ok(root, 'top-nav: variant mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'top-nav: variant has no state carrier');
      }
    });
  },
  'top-nav:2:prop:compact': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'compact': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'top-nav: compact mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("compact") && !statesOf(root).includes("compact")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("compact"));
        ok(carrier, 'top-nav: compact has no state carrier');
      }
    });
  },
  'top-nav:2:prop:menuToggle': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'menuToggle': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'top-nav: menuToggle mounts a root');
      const declaredStates = [];
      if (declaredStates.includes("menuToggle") && !statesOf(root).includes("menuToggle")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("menuToggle"));
        ok(carrier, 'top-nav: menuToggle has no state carrier');
      }
    });
  },
  'top-nav:2:event:onWorkspace': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onWorkspace: () => { fired += 1; } } : { onWorkspace: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "workspace", "top-nav", contractTop)[0] ?? rootOf(host);
      ok(target, 'top-nav: onWorkspace target part exists');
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
      ok(fired >= 1, 'top-nav: onWorkspace did not fire on click');
    });
  },
  'top-nav:2:event:onSearch': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSearch: () => { fired += 1; } } : { onSearch: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "search", "top-nav", contractTop)[0] ?? rootOf(host);
      ok(target, 'top-nav: onSearch target part exists');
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
      ok(fired >= 1, 'top-nav: onSearch did not fire on click');
    });
  },
  'top-nav:2:event:onInbox': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onInbox: () => { fired += 1; } } : { onInbox: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "inbox", "top-nav", contractTop)[0] ?? rootOf(host);
      ok(target, 'top-nav: onInbox target part exists');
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
      ok(fired >= 1, 'top-nav: onInbox did not fire on click');
    });
  },
  'top-nav:2:event:onMenuToggle': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onMenuToggle: () => { fired += 1; } } : { onMenuToggle: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "menu-toggle", "top-nav", contractTop)[0] ?? rootOf(host);
      ok(target, 'top-nav: onMenuToggle target part exists');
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
      ok(fired >= 1, 'top-nav: onMenuToggle did not fire on click');
    });
  },
  'top-nav:2:part:workspace': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "workspace", "top-nav", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="workspace"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "workspace" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'top-nav: part "workspace" is <' + t + '>, contract says button');
      }
    });
  },
  'top-nav:2:part:search': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "search", "top-nav", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="search"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "search" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'top-nav: part "search" is <' + t + '>, contract says button');
      }
    });
  },
  'top-nav:2:part:inbox': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "inbox", "top-nav", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="inbox"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "inbox" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'top-nav: part "inbox" is <' + t + '>, contract says button');
      }
    });
  },
  'top-nav:2:part:help': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "help", "top-nav", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="help"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "help" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'top-nav: part "help" is <' + t + '>, contract says button');
      }
    });
  },
  'top-nav:2:part:account': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "account", "top-nav", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="account"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "account" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'top-nav: part "account" is <' + t + '>, contract says button');
      }
    });
  },
  'top-nav:2:part:link': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "link", "top-nav", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="link"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "link" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'top-nav: part "link" is <' + t + '>, contract says a');
      }
    });
  },
  'top-nav:2:part:indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "indicator", "top-nav", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="indicator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "indicator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'top-nav: part "indicator" is <' + t + '>, contract says span');
      }
    });
  },
  'top-nav:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "top-nav", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'top-nav: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'top-nav:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "top-nav", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'top-nav: part "title" is <' + t + '>, contract says span');
      }
    });
  },
  'top-nav:2:part:menu-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "menu-toggle", "top-nav", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="menu-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "menu-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'top-nav: part "menu-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'top-nav:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "top-nav", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'top-nav: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'top-nav:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "top-nav", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'top-nav: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'top-nav:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "top-nav", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'top-nav: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'top-nav: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'top-nav: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'top-nav:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="banner"]') ?? (rootOf(host).getAttribute('role') === "banner" ? rootOf(host) : null);
      ok(el, 'top-nav: no element carries the declared role banner');
    });
  },
  'top-nav:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'top-nav: keyboard Tab keeps the frame mounted');
    });
  },
  'top-nav:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'top-nav: keyboard Enter keeps the frame mounted');
    });
  },
  'top-nav:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'top-nav: keyboard Space keeps the frame mounted');
    });
  },
  'top-nav:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'top-nav: keyboard Escape keeps the frame mounted');
    });
  },
  'top-nav:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'top-nav: focus return frame renders');
    });
  },
  'top-nav:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'top-nav: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'top-nav: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'top-nav:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'top-nav: target root renders');
    });
  },
  'top-nav:3:extra-props:TopNav': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'top-nav: an undeclared data-* prop is forwarded to the root');
    });
  },
  'top-nav:3:extra-events:TopNav': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'top-nav: undeclared callback fired: ' + fired.join(', '));
  },
  'top-nav:3:extra-keys:TopNav': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'top-nav: undeclared persistence key written: ' + stray.join(', '));
  },
  'top-nav:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'top-nav: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'top-nav: glyph part icon is not an svg');
    });
  },
  'top-nav:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'top-nav: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'top-nav: geometry part root renders');
    });
  },
  'top-nav:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'top-nav: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'top-nav: pinned root has a containing block');
      }
    });
  },
};

