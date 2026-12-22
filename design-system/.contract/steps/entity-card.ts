// Steps for entity-card: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'entity-card:2:prop:variant': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'variant': "cycle" }, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: variant mounts a root');
      const declaredStates = ["selected", "disabled", "loading"];
      if (declaredStates.includes("variant") && !statesOf(root).includes("variant")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("variant"));
        ok(carrier, 'entity-card: variant has no state carrier');
      }
    });
  },
  'entity-card:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: title mounts a root');
      const declaredStates = ["selected", "disabled", "loading"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'entity-card: title has no state carrier');
      }
    });
  },
  'entity-card:2:prop:cover': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'cover': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: cover mounts a root');
      const declaredStates = ["selected", "disabled", "loading"];
      if (declaredStates.includes("cover") && !statesOf(root).includes("cover")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("cover"));
        ok(carrier, 'entity-card: cover has no state carrier');
      }
    });
  },
  'entity-card:2:prop:logo': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'logo': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: logo mounts a root');
      const declaredStates = ["selected", "disabled", "loading"];
      if (declaredStates.includes("logo") && !statesOf(root).includes("logo")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("logo"));
        ok(carrier, 'entity-card: logo has no state carrier');
      }
    });
  },
  'entity-card:2:prop:metadata': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'metadata': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: metadata mounts a root');
      const declaredStates = ["selected", "disabled", "loading"];
      if (declaredStates.includes("metadata") && !statesOf(root).includes("metadata")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("metadata"));
        ok(carrier, 'entity-card: metadata has no state carrier');
      }
    });
  },
  'entity-card:2:prop:progress': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'progress': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: progress mounts a root');
      const declaredStates = ["selected", "disabled", "loading"];
      if (declaredStates.includes("progress") && !statesOf(root).includes("progress")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("progress"));
        ok(carrier, 'entity-card: progress has no state carrier');
      }
    });
  },
  'entity-card:2:prop:quickActions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'quickActions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: quickActions mounts a root');
      const declaredStates = ["selected", "disabled", "loading"];
      if (declaredStates.includes("quickActions") && !statesOf(root).includes("quickActions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("quickActions"));
        ok(carrier, 'entity-card: quickActions has no state carrier');
      }
    });
  },
  'entity-card:2:prop:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selected': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: selected mounts a root');
      const declaredStates = ["selected", "disabled", "loading"];
      if (declaredStates.includes("selected") && !statesOf(root).includes("selected")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selected"));
        ok(carrier, 'entity-card: selected has no state carrier');
      }
    });
  },
  'entity-card:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: disabled mounts a root');
      const declaredStates = ["selected", "disabled", "loading"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'entity-card: disabled has no state carrier');
      }
    });
  },
  'entity-card:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: loading mounts a root');
      const declaredStates = ["selected", "disabled", "loading"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'entity-card: loading has no state carrier');
      }
    });
  },
  'entity-card:2:event:onActivate': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onActivate: () => { fired += 1; } } : { onActivate: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "entity-card", contractTop)[0] ?? rootOf(host);
      ok(target, 'entity-card: onActivate target part exists');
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
      ok(fired >= 1, 'entity-card: onActivate did not fire on activate');
    });
  },
  'entity-card:2:event:onQuickAction': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onQuickAction: () => { fired += 1; } } : { onQuickAction: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "quick-action", "entity-card", contractTop)[0] ?? rootOf(host);
      ok(target, 'entity-card: onQuickAction target part exists');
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
      ok(fired >= 1, 'entity-card: onQuickAction did not fire on activate');
    });
  },
  'entity-card:2:part:cover': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "cover", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="cover"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "cover" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["img"];
        ok(allowed.includes(t), 'entity-card: part "cover" is <' + t + '>, contract says img');
      }
    });
  },
  'entity-card:2:part:logo': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "logo", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="logo"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "logo" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["img"];
        ok(allowed.includes(t), 'entity-card: part "logo" is <' + t + '>, contract says img');
      }
    });
  },
  'entity-card:2:part:mark': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "mark", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="mark"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "mark" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'entity-card: part "mark" is <' + t + '>, contract says span');
      }
    });
  },
  'entity-card:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "entity-card", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'entity-card: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'entity-card:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "entity-card", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'entity-card: part "title" is <' + t + '>, contract says span');
      }
    });
  },
  'entity-card:2:part:identifier': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "identifier", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="identifier"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "identifier" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'entity-card: part "identifier" is <' + t + '>, contract says span');
      }
    });
  },
  'entity-card:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'entity-card: part "description" is <' + t + '>, contract says p');
      }
    });
  },
  'entity-card:2:part:metadata': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "metadata", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="metadata"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "metadata" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'entity-card: part "metadata" is <' + t + '>, contract says span');
      }
    });
  },
  'entity-card:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'entity-card: part "label" is <' + t + '>, contract says span');
      }
    });
  },
  'entity-card:2:part:value': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "value", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="value"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "value" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'entity-card: part "value" is <' + t + '>, contract says span');
      }
    });
  },
  'entity-card:2:part:progress': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "progress", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="progress"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "progress" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'entity-card: part "progress" is <' + t + '>, contract says div');
      }
    });
  },
  'entity-card:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "entity-card", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'entity-card: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'entity-card:2:part:quick-action': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "quick-action", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="quick-action"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "quick-action" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'entity-card: part "quick-action" is <' + t + '>, contract says button');
      }
    });
  },
  'entity-card:2:part:skeleton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skeleton", "entity-card", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'entity-card: expected one [data-part="skeleton"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'entity-card: optional part "skeleton" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'entity-card: part "skeleton" is <' + t + '>, contract says div');
      }
    });
  },
  'entity-card:2:state:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selected': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selected")) || statesOf(rootOf(host)).includes("selected");
      ok(carrier, 'entity-card: state selected has no [data-state~="selected"] carrier');
    });
  },
  'entity-card:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'entity-card: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'entity-card:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'entity-card: state loading has no [data-state~="loading"] carrier');
    });
  },
  'entity-card:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="article"]') ?? (rootOf(host).getAttribute('role') === "article" ? rootOf(host) : null);
      ok(el, 'entity-card: no element carries the declared role article');
    });
  },
  'entity-card:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'entity-card: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'entity-card:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'entity-card: target root renders');
    });
  },
  'entity-card:3:extra-props:EntityCard': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'entity-card: an undeclared data-* prop is forwarded to the root');
    });
  },
  'entity-card:3:extra-events:EntityCard': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'entity-card: undeclared callback fired: ' + fired.join(', '));
  },
  'entity-card:3:extra-keys:EntityCard': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'entity-card: undeclared persistence key written: ' + stray.join(', '));
  },
  'entity-card:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'entity-card: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'entity-card: geometry part root renders');
    });
  },
  'entity-card:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'entity-card: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'entity-card: pinned root has a containing block');
      }
    });
  },
};

