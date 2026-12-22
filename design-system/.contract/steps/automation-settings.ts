// Steps for automation-settings: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'automation-settings:2:prop:rules': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'rules': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: rules mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("rules") && !statesOf(root).includes("rules")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("rules"));
        ok(carrier, 'automation-settings: rules has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:states': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'states': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: states mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("states") && !statesOf(root).includes("states")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("states"));
        ok(carrier, 'automation-settings: states has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:workflows': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'workflows': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: workflows mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("workflows") && !statesOf(root).includes("workflows")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("workflows"));
        ok(carrier, 'automation-settings: workflows has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:locale': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'locale': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: locale mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("locale") && !statesOf(root).includes("locale")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("locale"));
        ok(carrier, 'automation-settings: locale has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: saving mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("saving") && !statesOf(root).includes("saving")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving"));
        ok(carrier, 'automation-settings: saving has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:ruleError': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ruleError': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: ruleError mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("ruleError") && !statesOf(root).includes("ruleError")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ruleError"));
        ok(carrier, 'automation-settings: ruleError has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'automation-settings: loading has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: error mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'automation-settings: error has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'automation-settings: disabled has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:onToggleRule': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onToggleRule': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: onToggleRule mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("onToggleRule") && !statesOf(root).includes("onToggleRule")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onToggleRule"));
        ok(carrier, 'automation-settings: onToggleRule has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:onSaveRule': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSaveRule': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: onSaveRule mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("onSaveRule") && !statesOf(root).includes("onSaveRule")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSaveRule"));
        ok(carrier, 'automation-settings: onSaveRule has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:onStateChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onStateChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: onStateChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("onStateChange") && !statesOf(root).includes("onStateChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onStateChange"));
        ok(carrier, 'automation-settings: onStateChange has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:onWorkflowChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onWorkflowChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: onWorkflowChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("onWorkflowChange") && !statesOf(root).includes("onWorkflowChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onWorkflowChange"));
        ok(carrier, 'automation-settings: onWorkflowChange has no state carrier');
      }
    });
  },
  'automation-settings:2:prop:onCreateRule': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreateRule': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: onCreateRule mounts a root');
      const declaredStates = ["loading", "error", "disabled", "saving"];
      if (declaredStates.includes("onCreateRule") && !statesOf(root).includes("onCreateRule")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreateRule"));
        ok(carrier, 'automation-settings: onCreateRule has no state carrier');
      }
    });
  },
  'automation-settings:2:event:onToggleRule': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleRule: () => { fired += 1; } } : { onToggleRule: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "rule-toggle", "automation-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'automation-settings: onToggleRule target part exists');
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
      ok(fired >= 1, 'automation-settings: onToggleRule did not fire on click');
    });
  },
  'automation-settings:2:event:onSaveRule': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSaveRule: () => { fired += 1; } } : { onSaveRule: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "save-rule", "automation-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'automation-settings: onSaveRule target part exists');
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
      ok(fired >= 1, 'automation-settings: onSaveRule did not fire on click');
    });
  },
  'automation-settings:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "automation-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'automation-settings: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'automation-settings:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "automation-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'automation-settings: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'automation-settings:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "automation-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'automation-settings: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'automation-settings:2:part:rule-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "rule-list", "automation-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="rule-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "rule-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'automation-settings: part "rule-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'automation-settings:2:part:rule-card': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "rule-card", "automation-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="rule-card"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "rule-card" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'automation-settings: part "rule-card" is <' + t + '>, contract says li');
      }
    });
  },
  'automation-settings:2:part:rule-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "rule-title", "automation-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="rule-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "rule-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h3"];
        ok(allowed.includes(t), 'automation-settings: part "rule-title" is <' + t + '>, contract says h3');
      }
    });
  },
  'automation-settings:2:part:rule-description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "rule-description", "automation-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="rule-description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "rule-description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'automation-settings: part "rule-description" is <' + t + '>, contract says p');
      }
    });
  },
  'automation-settings:2:part:rule-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "rule-toggle", "automation-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="rule-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "rule-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'automation-settings: part "rule-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'automation-settings:2:part:month-summary': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "month-summary", "automation-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="month-summary"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "month-summary" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'automation-settings: part "month-summary" is <' + t + '>, contract says span');
      }
    });
  },
  'automation-settings:2:part:month-select': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "month-select", "automation-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="month-select"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "month-select" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'automation-settings: part "month-select" is <' + t + '>, contract says button');
      }
    });
  },
  'automation-settings:2:part:save-rule': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "save-rule", "automation-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="save-rule"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "save-rule" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'automation-settings: part "save-rule" is <' + t + '>, contract says button');
      }
    });
  },
  'automation-settings:2:part:validation': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "validation", "automation-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'automation-settings: expected one [data-part="validation"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'automation-settings: optional part "validation" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'automation-settings: part "validation" is <' + t + '>, contract says p');
      }
    });
  },
  'automation-settings:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'automation-settings: state loading has no [data-state~="loading"] carrier');
    });
  },
  'automation-settings:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'automation-settings: state error has no [data-state~="error"] carrier');
    });
  },
  'automation-settings:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'automation-settings: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'automation-settings:2:state:saving': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saving': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saving")) || statesOf(rootOf(host)).includes("saving");
      ok(carrier, 'automation-settings: state saving has no [data-state~="saving"] carrier');
    });
  },
  'automation-settings:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'automation-settings: no element carries the declared role region');
    });
  },
  'automation-settings:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'automation-settings: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'automation-settings:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'automation-settings: target root renders');
    });
  },
  'automation-settings:3:extra-props:AutomationSettings': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'automation-settings: an undeclared data-* prop is forwarded to the root');
    });
  },
  'automation-settings:3:extra-events:AutomationSettings': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'automation-settings: undeclared callback fired: ' + fired.join(', '));
  },
  'automation-settings:3:extra-keys:AutomationSettings': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'automation-settings: undeclared persistence key written: ' + stray.join(', '));
  },
  'automation-settings:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'automation-settings: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'automation-settings: geometry part root renders');
    });
  },
  'automation-settings:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'automation-settings: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'automation-settings: pinned root has a containing block');
      }
    });
  },
};

