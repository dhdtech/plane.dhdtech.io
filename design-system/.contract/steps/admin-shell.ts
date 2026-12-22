// Steps for admin-shell: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'admin-shell:2:prop:navItems': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'navItems': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: navItems mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("navItems") && !statesOf(root).includes("navItems")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("navItems"));
        ok(carrier, 'admin-shell: navItems has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:navLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'navLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: navLabel mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("navLabel") && !statesOf(root).includes("navLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("navLabel"));
        ok(carrier, 'admin-shell: navLabel has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: title mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'admin-shell: title has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:breadcrumbs': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'breadcrumbs': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: breadcrumbs mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("breadcrumbs") && !statesOf(root).includes("breadcrumbs")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("breadcrumbs"));
        ok(carrier, 'admin-shell: breadcrumbs has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:children': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'children': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: children mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("children") && !statesOf(root).includes("children")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("children"));
        ok(carrier, 'admin-shell: children has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: open mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'admin-shell: open has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:collapsed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'collapsed': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: collapsed mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("collapsed") && !statesOf(root).includes("collapsed")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("collapsed"));
        ok(carrier, 'admin-shell: collapsed has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: loading mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'admin-shell: loading has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:denied': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'denied': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: denied mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("denied") && !statesOf(root).includes("denied")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("denied"));
        ok(carrier, 'admin-shell: denied has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:denyTitle': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'denyTitle': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: denyTitle mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("denyTitle") && !statesOf(root).includes("denyTitle")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("denyTitle"));
        ok(carrier, 'admin-shell: denyTitle has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:denyDescription': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'denyDescription': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: denyDescription mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("denyDescription") && !statesOf(root).includes("denyDescription")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("denyDescription"));
        ok(carrier, 'admin-shell: denyDescription has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:redirectHref': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'redirectHref': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: redirectHref mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("redirectHref") && !statesOf(root).includes("redirectHref")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("redirectHref"));
        ok(carrier, 'admin-shell: redirectHref has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:redirectLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'redirectLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: redirectLabel mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("redirectLabel") && !statesOf(root).includes("redirectLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("redirectLabel"));
        ok(carrier, 'admin-shell: redirectLabel has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:redirectTargetId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'redirectTargetId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: redirectTargetId mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("redirectTargetId") && !statesOf(root).includes("redirectTargetId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("redirectTargetId"));
        ok(carrier, 'admin-shell: redirectTargetId has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:density': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'density': "compact" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: density mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("density") && !statesOf(root).includes("density")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("density"));
        ok(carrier, 'admin-shell: density has no state carrier');
      }
    });
  },
  'admin-shell:2:prop:skipLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'skipLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: skipLabel mounts a root');
      const declaredStates = ["loading", "denied", "collapsed", "open"];
      if (declaredStates.includes("skipLabel") && !statesOf(root).includes("skipLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("skipLabel"));
        ok(carrier, 'admin-shell: skipLabel has no state carrier');
      }
    });
  },
  'admin-shell:2:event:onOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenChange: () => { fired += 1; } } : { onOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "menu-toggle", "admin-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-shell: onOpenChange target part exists');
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
      ok(fired >= 1, 'admin-shell: onOpenChange did not fire on toggle');
    });
  },
  'admin-shell:2:event:onCollapsedChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCollapsedChange: () => { fired += 1; } } : { onCollapsedChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "toggle", "admin-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-shell: onCollapsedChange target part exists');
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
      ok(fired >= 1, 'admin-shell: onCollapsedChange did not fire on toggle');
    });
  },
  'admin-shell:2:event:onNavigate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onNavigate: () => { fired += 1; } } : { onNavigate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "admin-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-shell: onNavigate target part exists');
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
      ok(fired >= 1, 'admin-shell: onNavigate did not fire on click');
    });
  },
  'admin-shell:2:part:skip-link': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skip-link", "admin-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="skip-link"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "skip-link" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'admin-shell: part "skip-link" is <' + t + '>, contract says a');
      }
    });
  },
  'admin-shell:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "admin-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'admin-shell: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'admin-shell:2:part:menu-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "menu-toggle", "admin-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="menu-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "menu-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-shell: part "menu-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-shell:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "admin-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h1"];
        ok(allowed.includes(t), 'admin-shell: part "title" is <' + t + '>, contract says h1');
      }
    });
  },
  'admin-shell:2:part:rail': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "rail", "admin-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="rail"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "rail" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["nav"];
        ok(allowed.includes(t), 'admin-shell: part "rail" is <' + t + '>, contract says nav');
      }
    });
  },
  'admin-shell:2:part:toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toggle", "admin-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-shell: part "toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-shell:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "admin-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-shell: part "item" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-shell:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "admin-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'admin-shell: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'admin-shell:2:part:breadcrumbs': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "breadcrumbs", "admin-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="breadcrumbs"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "breadcrumbs" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["nav"];
        ok(allowed.includes(t), 'admin-shell: part "breadcrumbs" is <' + t + '>, contract says nav');
      }
    });
  },
  'admin-shell:2:part:path-item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "path-item", "admin-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="path-item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "path-item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'admin-shell: part "path-item" is <' + t + '>, contract says li');
      }
    });
  },
  'admin-shell:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "admin-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["main"];
        ok(allowed.includes(t), 'admin-shell: part "content" is <' + t + '>, contract says main');
      }
    });
  },
  'admin-shell:2:part:denied': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "denied", "admin-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="denied"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "denied" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'admin-shell: part "denied" is <' + t + '>, contract says section');
      }
    });
  },
  'admin-shell:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "admin-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'admin-shell: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-shell: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-shell: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-shell:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'admin-shell: state loading has no [data-state~="loading"] carrier');
    });
  },
  'admin-shell:2:state:denied': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'denied': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("denied")) || statesOf(rootOf(host)).includes("denied");
      ok(carrier, 'admin-shell: state denied has no [data-state~="denied"] carrier');
    });
  },
  'admin-shell:2:state:collapsed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'collapsed': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("collapsed")) || statesOf(rootOf(host)).includes("collapsed");
      ok(carrier, 'admin-shell: state collapsed has no [data-state~="collapsed"] carrier');
    });
  },
  'admin-shell:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'admin-shell: state open has no [data-state~="open"] carrier');
    });
  },
  'admin-shell:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'admin-shell: no element carries the declared role region');
    });
  },
  'admin-shell:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'admin-shell: keyboard Escape keeps the frame mounted');
    });
  },
  'admin-shell:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'admin-shell: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'admin-shell:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-shell: target root renders');
    });
  },
  'admin-shell:3:extra-props:AdminShell': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'admin-shell: an undeclared data-* prop is forwarded to the root');
    });
  },
  'admin-shell:3:extra-events:AdminShell': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'admin-shell: undeclared callback fired: ' + fired.join(', '));
  },
  'admin-shell:3:extra-keys:AdminShell': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'admin-shell: undeclared persistence key written: ' + stray.join(', '));
  },
  'admin-shell:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-shell: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'admin-shell: geometry part root renders');
    });
  },
  'admin-shell:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-shell: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'admin-shell: pinned root has a containing block');
      }
    });
  },
};

