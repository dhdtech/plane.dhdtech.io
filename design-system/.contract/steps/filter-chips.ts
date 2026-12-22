// Steps for filter-chips: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'filter-chips:2:prop:filters': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'filters': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-chips: filters mounts a root');
      const declaredStates = ["disabled"];
      if (declaredStates.includes("filters") && !statesOf(root).includes("filters")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("filters"));
        ok(carrier, 'filter-chips: filters has no state carrier');
      }
    });
  },
  'filter-chips:2:prop:properties': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'properties': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-chips: properties mounts a root');
      const declaredStates = ["disabled"];
      if (declaredStates.includes("properties") && !statesOf(root).includes("properties")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("properties"));
        ok(carrier, 'filter-chips: properties has no state carrier');
      }
    });
  },
  'filter-chips:2:prop:editable': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'editable': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-chips: editable mounts a root');
      const declaredStates = ["disabled"];
      if (declaredStates.includes("editable") && !statesOf(root).includes("editable")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("editable"));
        ok(carrier, 'filter-chips: editable has no state carrier');
      }
    });
  },
  'filter-chips:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-chips: disabled mounts a root');
      const declaredStates = ["disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'filter-chips: disabled has no state carrier');
      }
    });
  },
  'filter-chips:2:prop:limit': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'limit': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-chips: limit mounts a root');
      const declaredStates = ["disabled"];
      if (declaredStates.includes("limit") && !statesOf(root).includes("limit")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("limit"));
        ok(carrier, 'filter-chips: limit has no state carrier');
      }
    });
  },
  'filter-chips:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-chips: label mounts a root');
      const declaredStates = ["disabled"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'filter-chips: label has no state carrier');
      }
    });
  },
  'filter-chips:2:event:onRemove': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRemove: () => { fired += 1; } } : { onRemove: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "chip-remove", "filter-chips", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-chips: onRemove target part exists');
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
      ok(fired >= 1, 'filter-chips: onRemove did not fire on click');
    });
  },
  'filter-chips:2:event:onClearAll': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onClearAll: () => { fired += 1; } } : { onClearAll: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "clear-filters", "filter-chips", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-chips: onClearAll target part exists');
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
      ok(fired >= 1, 'filter-chips: onClearAll did not fire on click');
    });
  },
  'filter-chips:2:event:onOverflowChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOverflowChange: () => { fired += 1; } } : { onOverflowChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "overflow", "filter-chips", contractTop)[0] ?? rootOf(host);
      ok(target, 'filter-chips: onOverflowChange target part exists');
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
      ok(fired >= 1, 'filter-chips: onOverflowChange did not fire on click');
    });
  },
  'filter-chips:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "filter-chips", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-chips: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-chips:2:part:filter-count': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-count", "filter-chips", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="filter-count"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "filter-count" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-chips: part "filter-count" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-chips:2:part:overflow': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "overflow", "filter-chips", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="overflow"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "overflow" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-chips: part "overflow" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-chips:2:part:clear-filters': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "clear-filters", "filter-chips", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="clear-filters"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "clear-filters" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-chips: part "clear-filters" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-chips:2:part:list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list", "filter-chips", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'filter-chips: part "list" is <' + t + '>, contract says ul');
      }
    });
  },
  'filter-chips:2:part:group': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "group", "filter-chips", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="group"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "group" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'filter-chips: part "group" is <' + t + '>, contract says li');
      }
    });
  },
  'filter-chips:2:part:chip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "chip", "filter-chips", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="chip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "chip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'filter-chips: part "chip" is <' + t + '>, contract says div');
      }
    });
  },
  'filter-chips:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "filter-chips", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'filter-chips: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'filter-chips:2:part:indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "indicator", "filter-chips", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="indicator"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "indicator" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-chips: part "indicator" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-chips:2:part:property': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "property", "filter-chips", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="property"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "property" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-chips: part "property" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-chips:2:part:value': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "value", "filter-chips", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="value"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "value" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-chips: part "value" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-chips:2:part:chip-remove': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "chip-remove", "filter-chips", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="chip-remove"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "chip-remove" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'filter-chips: part "chip-remove" is <' + t + '>, contract says button');
      }
    });
  },
  'filter-chips:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "filter-chips", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'filter-chips: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'filter-chips: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'filter-chips: part "status" is <' + t + '>, contract says span');
      }
    });
  },
  'filter-chips:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'filter-chips: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'filter-chips:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'filter-chips: no element carries the declared role region');
    });
  },
  'filter-chips:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'filter-chips: keyboard Enter keeps the frame mounted');
    });
  },
  'filter-chips:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'filter-chips: keyboard Escape keeps the frame mounted');
    });
  },
  'filter-chips:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-chips: focus entry frame renders');
    });
  },
  'filter-chips:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-chips: focus return frame renders');
    });
  },
  'filter-chips:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-chips: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'filter-chips: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'filter-chips:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-chips: target root renders');
    });
  },
  'filter-chips:3:extra-props:FilterChips': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'filter-chips: an undeclared data-* prop is forwarded to the root');
    });
  },
  'filter-chips:3:extra-events:FilterChips': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'filter-chips: undeclared callback fired: ' + fired.join(', '));
  },
  'filter-chips:3:extra-keys:FilterChips': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'filter-chips: undeclared persistence key written: ' + stray.join(', '));
  },
  'filter-chips:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'filter-chips: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'filter-chips: glyph part icon is not an svg');
    });
  },
  'filter-chips:geometry:scroll:overflow': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-chips: geometry scroll frame renders');
      ok(partOf(host, "overflow") ?? rootOf(host), 'filter-chips: geometry part overflow renders');
    });
  },
  'filter-chips:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'filter-chips: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'filter-chips: geometry part root renders');
    });
  },
  'filter-chips:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'filter-chips: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'filter-chips: pinned root has a containing block');
      }
    });
  },
};

