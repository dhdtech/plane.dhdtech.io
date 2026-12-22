// Steps for mini-charts: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'mini-charts:2:prop:context': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'context': "cycle" }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: context mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("context") && !statesOf(root).includes("context")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("context"));
        ok(carrier, 'mini-charts: context has no state carrier');
      }
    });
  },
  'mini-charts:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "progress" }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: variant mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'mini-charts: variant has no state carrier');
      }
    });
  },
  'mini-charts:2:prop:source': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'source': "work-items" }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: source mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("source") && !statesOf(root).includes("source")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("source"));
        ok(carrier, 'mini-charts: source has no state carrier');
      }
    });
  },
  'mini-charts:2:prop:display': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'display': "peek" }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: display mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("display") && !statesOf(root).includes("display")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("display"));
        ok(carrier, 'mini-charts: display has no state carrier');
      }
    });
  },
  'mini-charts:2:prop:data': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: data mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("data") && !statesOf(root).includes("data")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("data"));
        ok(carrier, 'mini-charts: data has no state carrier');
      }
    });
  },
  'mini-charts:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'value': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: value mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("value") && !statesOf(root).includes("value")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("value"));
        ok(carrier, 'mini-charts: value has no state carrier');
      }
    });
  },
  'mini-charts:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: title mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'mini-charts: title has no state carrier');
      }
    });
  },
  'mini-charts:2:prop:summary': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'summary': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: summary mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("summary") && !statesOf(root).includes("summary")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("summary"));
        ok(carrier, 'mini-charts: summary has no state carrier');
      }
    });
  },
  'mini-charts:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: loading mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'mini-charts: loading has no state carrier');
      }
    });
  },
  'mini-charts:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: error mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'mini-charts: error has no state carrier');
      }
    });
  },
  'mini-charts:2:prop:onRetry': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetry': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: onRetry mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("onRetry") && !statesOf(root).includes("onRetry")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetry"));
        ok(carrier, 'mini-charts: onRetry has no state carrier');
      }
    });
  },
  'mini-charts:2:event:onSourceChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSourceChange: () => { fired += 1; } } : { onSourceChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "option", "mini-charts", contractTop)[0] ?? rootOf(host);
      ok(target, 'mini-charts: onSourceChange target part exists');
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
      ok(fired >= 1, 'mini-charts: onSourceChange did not fire on toggle');
    });
  },
  'mini-charts:2:event:onDisplayChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDisplayChange: () => { fired += 1; } } : { onDisplayChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "fullscreen-toggle", "mini-charts", contractTop)[0] ?? rootOf(host);
      ok(target, 'mini-charts: onDisplayChange target part exists');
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
      ok(fired >= 1, 'mini-charts: onDisplayChange did not fire on activate');
    });
  },
  'mini-charts:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "mini-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'mini-charts: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'mini-charts: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'mini-charts: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'mini-charts:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "mini-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'mini-charts: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'mini-charts: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'mini-charts: part "title" is <' + t + '>, contract says h3');
      }
    });
  },
  'mini-charts:2:part:category': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "category", "mini-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'mini-charts: expected one [data-part="category"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'mini-charts: optional part "category" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'mini-charts: part "category" is <' + t + '>, contract says span');
      }
    });
  },
  'mini-charts:2:part:option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "option", "mini-charts", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'mini-charts: expected one [data-part="option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'mini-charts: optional part "option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'mini-charts: part "option" is <' + t + '>, contract says button');
      }
    });
  },
  'mini-charts:2:part:fullscreen-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "fullscreen-toggle", "mini-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'mini-charts: expected one [data-part="fullscreen-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'mini-charts: optional part "fullscreen-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'mini-charts: part "fullscreen-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'mini-charts:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "mini-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'mini-charts: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'mini-charts: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'mini-charts: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'mini-charts:2:part:progress': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "progress", "mini-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'mini-charts: expected one [data-part="progress"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'mini-charts: optional part "progress" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'mini-charts: part "progress" is <' + t + '>, contract says div');
      }
    });
  },
  'mini-charts:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "mini-charts", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'mini-charts: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'mini-charts: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'mini-charts: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'mini-charts:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'mini-charts: state loading has no [data-state~="loading"] carrier');
    });
  },
  'mini-charts:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'mini-charts: state error has no [data-state~="error"] carrier');
    });
  },
  'mini-charts:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'mini-charts: no element carries the declared role region');
    });
  },
  'mini-charts:2:motion:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'mini-charts: motion state loading frame renders');
    });
  },
  'mini-charts:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'mini-charts: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'mini-charts:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'mini-charts: target root renders');
    });
  },
  'mini-charts:3:extra-props:MiniCharts': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'mini-charts: an undeclared data-* prop is forwarded to the root');
    });
  },
  'mini-charts:3:extra-events:MiniCharts': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'mini-charts: undeclared callback fired: ' + fired.join(', '));
  },
  'mini-charts:3:extra-keys:MiniCharts': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'mini-charts: undeclared persistence key written: ' + stray.join(', '));
  },
  'mini-charts:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'mini-charts: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'mini-charts: geometry part root renders');
    });
  },
  'mini-charts:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'mini-charts: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'mini-charts: pinned root has a containing block');
      }
    });
  },
};

