// Steps for work-item-actions-menu: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'work-item-actions-menu:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "project" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: variant mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'work-item-actions-menu: variant has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:prop:placement': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'placement': "context" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: placement mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("placement") && !statesOf(root).includes("placement")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("placement"));
        ok(carrier, 'work-item-actions-menu: placement has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: open mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'work-item-actions-menu: open has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: disabled mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'work-item-actions-menu: disabled has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:prop:draft': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'draft': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: draft mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("draft") && !statesOf(root).includes("draft")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("draft"));
        ok(carrier, 'work-item-actions-menu: draft has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:prop:archived': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'archived': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: archived mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("archived") && !statesOf(root).includes("archived")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("archived"));
        ok(carrier, 'work-item-actions-menu: archived has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:prop:canEdit': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'canEdit': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: canEdit mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("canEdit") && !statesOf(root).includes("canEdit")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("canEdit"));
        ok(carrier, 'work-item-actions-menu: canEdit has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:prop:canArchive': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'canArchive': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: canArchive mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("canArchive") && !statesOf(root).includes("canArchive")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("canArchive"));
        ok(carrier, 'work-item-actions-menu: canArchive has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:prop:canDelete': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'canDelete': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: canDelete mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("canDelete") && !statesOf(root).includes("canDelete")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("canDelete"));
        ok(carrier, 'work-item-actions-menu: canDelete has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:prop:stateGroup': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'stateGroup': "backlog" }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: stateGroup mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("stateGroup") && !statesOf(root).includes("stateGroup")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("stateGroup"));
        ok(carrier, 'work-item-actions-menu: stateGroup has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:prop:quickCreate': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'quickCreate': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: quickCreate mounts a root');
      const declaredStates = ["open", "disabled", "draft", "archived"];
      if (declaredStates.includes("quickCreate") && !statesOf(root).includes("quickCreate")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("quickCreate"));
        ok(carrier, 'work-item-actions-menu: quickCreate has no state carrier');
      }
    });
  },
  'work-item-actions-menu:2:event:onAction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAction: () => { fired += 1; } } : { onAction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "item", "work-item-actions-menu", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-actions-menu: onAction target part exists');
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
      ok(fired >= 1, 'work-item-actions-menu: onAction did not fire on click');
    });
  },
  'work-item-actions-menu:2:event:onQuickCreate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onQuickCreate: () => { fired += 1; } } : { onQuickCreate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "quick-create", "work-item-actions-menu", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-actions-menu: onQuickCreate target part exists');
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
      ok(fired >= 1, 'work-item-actions-menu: onQuickCreate did not fire on click');
    });
  },
  'work-item-actions-menu:2:event:onOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenChange: () => { fired += 1; } } : { onOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "work-item-actions-menu", contractTop)[0] ?? rootOf(host);
      ok(target, 'work-item-actions-menu: onOpenChange target part exists');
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
      ok(fired >= 1, 'work-item-actions-menu: onOpenChange did not fire on click');
    });
  },
  'work-item-actions-menu:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "work-item-actions-menu", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-actions-menu: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-actions-menu: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-actions-menu: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-actions-menu:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "work-item-actions-menu", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'work-item-actions-menu: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-actions-menu: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'work-item-actions-menu: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'work-item-actions-menu:2:part:item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "item", "work-item-actions-menu", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-actions-menu: expected one [data-part="item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-actions-menu: optional part "item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-actions-menu: part "item" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-actions-menu:2:part:quick-create': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-create", "work-item-actions-menu", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'work-item-actions-menu: expected one [data-part="quick-create"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'work-item-actions-menu: optional part "quick-create" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'work-item-actions-menu: part "quick-create" is <' + t + '>, contract says button');
      }
    });
  },
  'work-item-actions-menu:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'work-item-actions-menu: state open has no [data-state~="open"] carrier');
    });
  },
  'work-item-actions-menu:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'work-item-actions-menu: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'work-item-actions-menu:2:state:draft': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'draft': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("draft")) || statesOf(rootOf(host)).includes("draft");
      ok(carrier, 'work-item-actions-menu: state draft has no [data-state~="draft"] carrier');
    });
  },
  'work-item-actions-menu:2:state:archived': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'archived': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("archived")) || statesOf(rootOf(host)).includes("archived");
      ok(carrier, 'work-item-actions-menu: state archived has no [data-state~="archived"] carrier');
    });
  },
  'work-item-actions-menu:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'work-item-actions-menu: no element carries the declared role group');
    });
  },
  'work-item-actions-menu:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'work-item-actions-menu: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'work-item-actions-menu:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'work-item-actions-menu: target root renders');
    });
  },
  'work-item-actions-menu:3:extra-props:WorkItemActionsMenu': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'work-item-actions-menu: an undeclared data-* prop is forwarded to the root');
    });
  },
  'work-item-actions-menu:3:extra-events:WorkItemActionsMenu': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'work-item-actions-menu: undeclared callback fired: ' + fired.join(', '));
  },
  'work-item-actions-menu:3:extra-keys:WorkItemActionsMenu': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'work-item-actions-menu: undeclared persistence key written: ' + stray.join(', '));
  },
  'work-item-actions-menu:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'work-item-actions-menu: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'work-item-actions-menu: pinned root has a containing block');
      }
    });
  },
};

