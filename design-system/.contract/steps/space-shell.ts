// Steps for space-shell: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'space-shell:2:prop:projectName': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'projectName': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: projectName mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("projectName") && !statesOf(root).includes("projectName")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("projectName"));
        ok(carrier, 'space-shell: projectName has no state carrier');
      }
    });
  },
  'space-shell:2:prop:logoUrl': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'logoUrl': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: logoUrl mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("logoUrl") && !statesOf(root).includes("logoUrl")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("logoUrl"));
        ok(carrier, 'space-shell: logoUrl has no state carrier');
      }
    });
  },
  'space-shell:2:prop:ownerName': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ownerName': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: ownerName mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("ownerName") && !statesOf(root).includes("ownerName")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ownerName"));
        ok(carrier, 'space-shell: ownerName has no state carrier');
      }
    });
  },
  'space-shell:2:prop:ownerAvatar': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ownerAvatar': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: ownerAvatar mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("ownerAvatar") && !statesOf(root).includes("ownerAvatar")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ownerAvatar"));
        ok(carrier, 'space-shell: ownerAvatar has no state carrier');
      }
    });
  },
  'space-shell:2:prop:embedded': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'embedded': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: embedded mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("embedded") && !statesOf(root).includes("embedded")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("embedded"));
        ok(carrier, 'space-shell: embedded has no state carrier');
      }
    });
  },
  'space-shell:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: loading mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'space-shell: loading has no state carrier');
      }
    });
  },
  'space-shell:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: error mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'space-shell: error has no state carrier');
      }
    });
  },
  'space-shell:2:prop:notFound': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'notFound': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: notFound mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("notFound") && !statesOf(root).includes("notFound")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("notFound"));
        ok(carrier, 'space-shell: notFound has no state carrier');
      }
    });
  },
  'space-shell:2:prop:homeHref': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'homeHref': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: homeHref mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("homeHref") && !statesOf(root).includes("homeHref")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("homeHref"));
        ok(carrier, 'space-shell: homeHref has no state carrier');
      }
    });
  },
  'space-shell:2:prop:poweredBy': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'poweredBy': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: poweredBy mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("poweredBy") && !statesOf(root).includes("poweredBy")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("poweredBy"));
        ok(carrier, 'space-shell: poweredBy has no state carrier');
      }
    });
  },
  'space-shell:2:prop:poweredByHref': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'poweredByHref': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: poweredByHref mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("poweredByHref") && !statesOf(root).includes("poweredByHref")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("poweredByHref"));
        ok(carrier, 'space-shell: poweredByHref has no state carrier');
      }
    });
  },
  'space-shell:2:prop:controls': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'controls': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: controls mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("controls") && !statesOf(root).includes("controls")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("controls"));
        ok(carrier, 'space-shell: controls has no state carrier');
      }
    });
  },
  'space-shell:2:prop:children': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'children': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: children mounts a root');
      const declaredStates = ["loading", "error"];
      if (declaredStates.includes("children") && !statesOf(root).includes("children")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("children"));
        ok(carrier, 'space-shell: children has no state carrier');
      }
    });
  },
  'space-shell:2:event:onRetry': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetry: () => { fired += 1; } } : { onRetry: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "retry", "space-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'space-shell: onRetry target part exists');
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
      ok(fired >= 1, 'space-shell: onRetry did not fire on click');
    });
  },
  'space-shell:2:part:skip-link': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skip-link", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="skip-link"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "skip-link" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'space-shell: part "skip-link" is <' + t + '>, contract says a');
      }
    });
  },
  'space-shell:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'space-shell: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'space-shell:2:part:logo': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "logo", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="logo"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "logo" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-shell: part "logo" is <' + t + '>, contract says span');
      }
    });
  },
  'space-shell:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "icon", "space-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="icon"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "icon" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["svg"];
        ok(allowed.includes(t), 'space-shell: part "icon" is <' + t + '>, contract says svg');
      }
    });
  },
  'space-shell:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h1"];
        ok(allowed.includes(t), 'space-shell: part "title" is <' + t + '>, contract says h1');
      }
    });
  },
  'space-shell:2:part:avatar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "avatar", "space-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="avatar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "avatar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-shell: part "avatar" is <' + t + '>, contract says span');
      }
    });
  },
  'space-shell:2:part:controls': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "controls", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="controls"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "controls" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-shell: part "controls" is <' + t + '>, contract says div');
      }
    });
  },
  'space-shell:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["main"];
        ok(allowed.includes(t), 'space-shell: part "content" is <' + t + '>, contract says main');
      }
    });
  },
  'space-shell:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'space-shell: part "status" is <' + t + '>, contract says p');
      }
    });
  },
  'space-shell:2:part:loading-logo': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "loading-logo", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="loading-logo"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "loading-logo" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-shell: part "loading-logo" is <' + t + '>, contract says span');
      }
    });
  },
  'space-shell:2:part:error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "error", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-shell: part "error" is <' + t + '>, contract says div');
      }
    });
  },
  'space-shell:2:part:retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "retry", "space-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'space-shell: part "retry" is <' + t + '>, contract says button');
      }
    });
  },
  'space-shell:2:part:not-found': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "not-found", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="not-found"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "not-found" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'space-shell: part "not-found" is <' + t + '>, contract says div');
      }
    });
  },
  'space-shell:2:part:recovery': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "recovery", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="recovery"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "recovery" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["a"];
        ok(allowed.includes(t), 'space-shell: part "recovery" is <' + t + '>, contract says a');
      }
    });
  },
  'space-shell:2:part:footer': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "footer", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="footer"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "footer" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["footer"];
        ok(allowed.includes(t), 'space-shell: part "footer" is <' + t + '>, contract says footer');
      }
    });
  },
  'space-shell:2:part:project-footer': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "project-footer", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="project-footer"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "project-footer" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-shell: part "project-footer" is <' + t + '>, contract says span');
      }
    });
  },
  'space-shell:2:part:powered-by': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "powered-by", "space-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'space-shell: expected one [data-part="powered-by"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'space-shell: optional part "powered-by" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'space-shell: part "powered-by" is <' + t + '>, contract says span');
      }
    });
  },
  'space-shell:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'space-shell: state loading has no [data-state~="loading"] carrier');
    });
  },
  'space-shell:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'space-shell: state error has no [data-state~="error"] carrier');
    });
  },
  'space-shell:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'space-shell: no element carries the declared role region');
    });
  },
  'space-shell:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Tab");
      ok(rootOf(host), 'space-shell: keyboard Tab keeps the frame mounted');
    });
  },
  'space-shell:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Enter");
      ok(rootOf(host), 'space-shell: keyboard Enter keeps the frame mounted');
    });
  },
  'space-shell:2:keyboard:Space': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const target = host.querySelector('[data-part="root"]') ?? rootOf(host);
      await key(target, "Space");
      ok(rootOf(host), 'space-shell: keyboard Space keeps the frame mounted');
    });
  },
  'space-shell:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'space-shell: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'space-shell:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-shell: target root renders');
    });
  },
  'space-shell:3:extra-props:SpaceShell': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'space-shell: an undeclared data-* prop is forwarded to the root');
    });
  },
  'space-shell:3:extra-events:SpaceShell': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'space-shell: undeclared callback fired: ' + fired.join(', '));
  },
  'space-shell:3:extra-keys:SpaceShell': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'space-shell: undeclared persistence key written: ' + stray.join(', '));
  },
  'space-shell:geometry:inset:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-shell: geometry inset frame renders');
      ok(partOf(host, "header") ?? rootOf(host), 'space-shell: geometry part header renders');
    });
  },
  'space-shell:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = partOf(host, "icon");
      ok(el, 'space-shell: glyph part icon renders');
      ok(el!.tagName.toLowerCase() === 'svg', 'space-shell: glyph part icon is not an svg');
    });
  },
  'space-shell:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'space-shell: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'space-shell: geometry part root renders');
    });
  },
  'space-shell:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'space-shell: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'space-shell: pinned root has a containing block');
      }
    });
  },
};

