// Steps for analytics-shell: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'analytics-shell:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: title mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'analytics-shell: title has no state carrier');
      }
    });
  },
  'analytics-shell:2:prop:subtitle': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'subtitle': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: subtitle mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("subtitle") && !statesOf(root).includes("subtitle")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("subtitle"));
        ok(carrier, 'analytics-shell: subtitle has no state carrier');
      }
    });
  },
  'analytics-shell:2:prop:headerActions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'headerActions': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: headerActions mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("headerActions") && !statesOf(root).includes("headerActions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("headerActions"));
        ok(carrier, 'analytics-shell: headerActions has no state carrier');
      }
    });
  },
  'analytics-shell:2:prop:tabs': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tabs': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: tabs mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("tabs") && !statesOf(root).includes("tabs")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tabs"));
        ok(carrier, 'analytics-shell: tabs has no state carrier');
      }
    });
  },
  'analytics-shell:2:prop:tab': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tab': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: tab mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("tab") && !statesOf(root).includes("tab")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tab"));
        ok(carrier, 'analytics-shell: tab has no state carrier');
      }
    });
  },
  'analytics-shell:2:prop:sections': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'sections': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: sections mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("sections") && !statesOf(root).includes("sections")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("sections"));
        ok(carrier, 'analytics-shell: sections has no state carrier');
      }
    });
  },
  'analytics-shell:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: loading mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'analytics-shell: loading has no state carrier');
      }
    });
  },
  'analytics-shell:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: error mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'analytics-shell: error has no state carrier');
      }
    });
  },
  'analytics-shell:2:prop:onRetry': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetry': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: onRetry mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("onRetry") && !statesOf(root).includes("onRetry")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetry"));
        ok(carrier, 'analytics-shell: onRetry has no state carrier');
      }
    });
  },
  'analytics-shell:2:event:onTabChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTabChange: () => { fired += 1; } } : { onTabChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "tabs", "analytics-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'analytics-shell: onTabChange target part exists');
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
      ok(fired >= 1, 'analytics-shell: onTabChange did not fire on select');
    });
  },
  'analytics-shell:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "analytics-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'analytics-shell: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'analytics-shell:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "analytics-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'analytics-shell: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'analytics-shell:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "analytics-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'analytics-shell: part "description" is <' + t + '>, contract says p');
      }
    });
  },
  'analytics-shell:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "analytics-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'analytics-shell: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'analytics-shell:2:part:tabs': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tabs", "analytics-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="tabs"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "tabs" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'analytics-shell: part "tabs" is <' + t + '>, contract says div');
      }
    });
  },
  'analytics-shell:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "analytics-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'analytics-shell: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'analytics-shell:2:part:section': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "section", "analytics-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="section"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "section" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'analytics-shell: part "section" is <' + t + '>, contract says section');
      }
    });
  },
  'analytics-shell:2:part:section-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "section-title", "analytics-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="section-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "section-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'analytics-shell: part "section-title" is <' + t + '>, contract says h3');
      }
    });
  },
  'analytics-shell:2:part:section-actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "section-actions", "analytics-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="section-actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "section-actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'analytics-shell: part "section-actions" is <' + t + '>, contract says div');
      }
    });
  },
  'analytics-shell:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "analytics-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'analytics-shell: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'analytics-shell:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "analytics-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'analytics-shell: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'analytics-shell: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'analytics-shell: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'analytics-shell:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'analytics-shell: state loading has no [data-state~="loading"] carrier');
    });
  },
  'analytics-shell:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'analytics-shell: state error has no [data-state~="error"] carrier');
    });
  },
  'analytics-shell:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'analytics-shell: no element carries the declared role region');
    });
  },
  'analytics-shell:2:motion:loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'analytics-shell: motion state loading frame renders');
    });
  },
  'analytics-shell:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'analytics-shell: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'analytics-shell:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'analytics-shell: target root renders');
    });
  },
  'analytics-shell:3:extra-props:AnalyticsShell': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'analytics-shell: an undeclared data-* prop is forwarded to the root');
    });
  },
  'analytics-shell:3:extra-events:AnalyticsShell': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'analytics-shell: undeclared callback fired: ' + fired.join(', '));
  },
  'analytics-shell:3:extra-keys:AnalyticsShell': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'analytics-shell: undeclared persistence key written: ' + stray.join(', '));
  },
  'analytics-shell:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'analytics-shell: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'analytics-shell: geometry part root renders');
    });
  },
  'analytics-shell:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'analytics-shell: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'analytics-shell: pinned root has a containing block');
      }
    });
  },
};

