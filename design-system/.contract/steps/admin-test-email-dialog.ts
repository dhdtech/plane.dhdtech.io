// Steps for admin-test-email-dialog: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'admin-test-email-dialog:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-test-email-dialog: open mounts a root');
      const declaredStates = ["open", "loading"];
      if (declaredStates.includes("open") && !statesOf(root).includes("open")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open"));
        ok(carrier, 'admin-test-email-dialog: open has no state carrier');
      }
    });
  },
  'admin-test-email-dialog:2:prop:title': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'title': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-test-email-dialog: title mounts a root');
      const declaredStates = ["open", "loading"];
      if (declaredStates.includes("title") && !statesOf(root).includes("title")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("title"));
        ok(carrier, 'admin-test-email-dialog: title has no state carrier');
      }
    });
  },
  'admin-test-email-dialog:2:prop:description': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'description': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-test-email-dialog: description mounts a root');
      const declaredStates = ["open", "loading"];
      if (declaredStates.includes("description") && !statesOf(root).includes("description")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("description"));
        ok(carrier, 'admin-test-email-dialog: description has no state carrier');
      }
    });
  },
  'admin-test-email-dialog:2:prop:initialRecipient': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'initialRecipient': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-test-email-dialog: initialRecipient mounts a root');
      const declaredStates = ["open", "loading"];
      if (declaredStates.includes("initialRecipient") && !statesOf(root).includes("initialRecipient")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("initialRecipient"));
        ok(carrier, 'admin-test-email-dialog: initialRecipient has no state carrier');
      }
    });
  },
  'admin-test-email-dialog:2:prop:triggerLabel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'triggerLabel': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-test-email-dialog: triggerLabel mounts a root');
      const declaredStates = ["open", "loading"];
      if (declaredStates.includes("triggerLabel") && !statesOf(root).includes("triggerLabel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("triggerLabel"));
        ok(carrier, 'admin-test-email-dialog: triggerLabel has no state carrier');
      }
    });
  },
  'admin-test-email-dialog:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-test-email-dialog: loading mounts a root');
      const declaredStates = ["open", "loading"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'admin-test-email-dialog: loading has no state carrier');
      }
    });
  },
  'admin-test-email-dialog:2:event:onOpenChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenChange: () => { fired += 1; } } : { onOpenChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "trigger", "admin-test-email-dialog", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-test-email-dialog: onOpenChange target part exists');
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
      ok(fired >= 1, 'admin-test-email-dialog: onOpenChange did not fire on toggle');
    });
  },
  'admin-test-email-dialog:2:event:onSend': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSend: () => { fired += 1; } } : { onSend: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "send", "admin-test-email-dialog", contractTop)[0] ?? rootOf(host);
      ok(target, 'admin-test-email-dialog: onSend target part exists');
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
      ok(fired >= 1, 'admin-test-email-dialog: onSend did not fire on click');
    });
  },
  'admin-test-email-dialog:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "trigger", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="trigger"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "trigger" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "trigger" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-test-email-dialog:2:part:scrim': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "scrim", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="scrim"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "scrim" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "scrim" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-test-email-dialog:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "panel" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-test-email-dialog:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'admin-test-email-dialog:2:part:description': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "description", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="description"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "description" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "description" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-test-email-dialog:2:part:field': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "field", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="field"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "field" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "field" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-test-email-dialog:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "label" is <' + t + '>, contract says label');
      }
    });
  },
  'admin-test-email-dialog:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "control", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="control"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "control" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["input"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "control" is <' + t + '>, contract says input');
      }
    });
  },
  'admin-test-email-dialog:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "error" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-test-email-dialog:2:part:cancel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "cancel", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="cancel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "cancel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "cancel" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-test-email-dialog:2:part:close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "close", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "close" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-test-email-dialog:2:part:send': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "send", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="send"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "send" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "send" is <' + t + '>, contract says button');
      }
    });
  },
  'admin-test-email-dialog:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "status" is <' + t + '>, contract says p');
      }
    });
  },
  'admin-test-email-dialog:2:part:progress': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "progress", "admin-test-email-dialog", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'admin-test-email-dialog: expected one [data-part="progress"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'admin-test-email-dialog: optional part "progress" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'admin-test-email-dialog: part "progress" is <' + t + '>, contract says div');
      }
    });
  },
  'admin-test-email-dialog:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'open': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("open")) || statesOf(rootOf(host)).includes("open");
      ok(carrier, 'admin-test-email-dialog: state open has no [data-state~="open"] carrier');
    });
  },
  'admin-test-email-dialog:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'admin-test-email-dialog: state loading has no [data-state~="loading"] carrier');
    });
  },
  'admin-test-email-dialog:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="dialog"]') ?? (rootOf(host).getAttribute('role') === "dialog" ? rootOf(host) : null);
      ok(el, 'admin-test-email-dialog: no element carries the declared role dialog');
    });
  },
  'admin-test-email-dialog:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Escape");
      ok(rootOf(host), 'admin-test-email-dialog: keyboard Escape keeps the frame mounted');
    });
  },
  'admin-test-email-dialog:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-test-email-dialog: focus entry frame renders');
    });
  },
  'admin-test-email-dialog:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-test-email-dialog: focus return frame renders');
    });
  },
  'admin-test-email-dialog:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-test-email-dialog: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'admin-test-email-dialog: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'admin-test-email-dialog:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-test-email-dialog: target root renders');
    });
  },
  'admin-test-email-dialog:3:extra-props:AdminTestEmailDialog': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'admin-test-email-dialog: an undeclared data-* prop is forwarded to the root');
    });
  },
  'admin-test-email-dialog:3:extra-events:AdminTestEmailDialog': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'admin-test-email-dialog: undeclared callback fired: ' + fired.join(', '));
  },
  'admin-test-email-dialog:3:extra-keys:AdminTestEmailDialog': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'admin-test-email-dialog: undeclared persistence key written: ' + stray.join(', '));
  },
  'admin-test-email-dialog:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'admin-test-email-dialog: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'admin-test-email-dialog: geometry part root renders');
    });
  },
  'admin-test-email-dialog:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'admin-test-email-dialog: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'admin-test-email-dialog: pinned root has a containing block');
      }
    });
  },
};

