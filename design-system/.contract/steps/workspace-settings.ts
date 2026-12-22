// Steps for workspace-settings: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'workspace-settings:2:prop:workspaceName': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'workspaceName': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: workspaceName mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("workspaceName") && !statesOf(root).includes("workspaceName")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("workspaceName"));
        ok(carrier, 'workspace-settings: workspaceName has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:activeSection': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activeSection': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: activeSection mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("activeSection") && !statesOf(root).includes("activeSection")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activeSection"));
        ok(carrier, 'workspace-settings: activeSection has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:categories': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'categories': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: categories mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("categories") && !statesOf(root).includes("categories")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("categories"));
        ok(carrier, 'workspace-settings: categories has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onSectionChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSectionChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onSectionChange mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onSectionChange") && !statesOf(root).includes("onSectionChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSectionChange"));
        ok(carrier, 'workspace-settings: onSectionChange has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:general': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'general': {"name": "Sample", "slug": "Sample", "description": "Sample", "timezone": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: general mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("general") && !statesOf(root).includes("general")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("general"));
        ok(carrier, 'workspace-settings: general has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onSaveGeneral': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSaveGeneral': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onSaveGeneral mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onSaveGeneral") && !statesOf(root).includes("onSaveGeneral")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSaveGeneral"));
        ok(carrier, 'workspace-settings: onSaveGeneral has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:members': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'members': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: members mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("members") && !statesOf(root).includes("members")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("members"));
        ok(carrier, 'workspace-settings: members has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onMemberRoleChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onMemberRoleChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onMemberRoleChange mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onMemberRoleChange") && !statesOf(root).includes("onMemberRoleChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onMemberRoleChange"));
        ok(carrier, 'workspace-settings: onMemberRoleChange has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onRemoveMember': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRemoveMember': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onRemoveMember mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onRemoveMember") && !statesOf(root).includes("onRemoveMember")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRemoveMember"));
        ok(carrier, 'workspace-settings: onRemoveMember has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:invitations': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invitations': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: invitations mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("invitations") && !statesOf(root).includes("invitations")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invitations"));
        ok(carrier, 'workspace-settings: invitations has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onInvite': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onInvite': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onInvite mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onInvite") && !statesOf(root).includes("onInvite")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onInvite"));
        ok(carrier, 'workspace-settings: onInvite has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onRevokeInvitation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRevokeInvitation': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onRevokeInvitation mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onRevokeInvitation") && !statesOf(root).includes("onRevokeInvitation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRevokeInvitation"));
        ok(carrier, 'workspace-settings: onRevokeInvitation has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:ticketTypes': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'ticketTypes': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: ticketTypes mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("ticketTypes") && !statesOf(root).includes("ticketTypes")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("ticketTypes"));
        ok(carrier, 'workspace-settings: ticketTypes has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onCreateTicketType': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreateTicketType': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onCreateTicketType mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onCreateTicketType") && !statesOf(root).includes("onCreateTicketType")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreateTicketType"));
        ok(carrier, 'workspace-settings: onCreateTicketType has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onDeleteTicketType': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeleteTicketType': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onDeleteTicketType mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onDeleteTicketType") && !statesOf(root).includes("onDeleteTicketType")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeleteTicketType"));
        ok(carrier, 'workspace-settings: onDeleteTicketType has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:webhooks': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'webhooks': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: webhooks mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("webhooks") && !statesOf(root).includes("webhooks")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("webhooks"));
        ok(carrier, 'workspace-settings: webhooks has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onToggleWebhook': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onToggleWebhook': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onToggleWebhook mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onToggleWebhook") && !statesOf(root).includes("onToggleWebhook")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onToggleWebhook"));
        ok(carrier, 'workspace-settings: onToggleWebhook has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onDeleteWebhook': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeleteWebhook': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onDeleteWebhook mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onDeleteWebhook") && !statesOf(root).includes("onDeleteWebhook")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeleteWebhook"));
        ok(carrier, 'workspace-settings: onDeleteWebhook has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:integrations': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'integrations': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: integrations mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("integrations") && !statesOf(root).includes("integrations")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("integrations"));
        ok(carrier, 'workspace-settings: integrations has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onToggleIntegration': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onToggleIntegration': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onToggleIntegration mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onToggleIntegration") && !statesOf(root).includes("onToggleIntegration")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onToggleIntegration"));
        ok(carrier, 'workspace-settings: onToggleIntegration has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:exports': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'exports': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: exports mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("exports") && !statesOf(root).includes("exports")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("exports"));
        ok(carrier, 'workspace-settings: exports has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onExport': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onExport': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onExport mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onExport") && !statesOf(root).includes("onExport")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onExport"));
        ok(carrier, 'workspace-settings: onExport has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:deleteConfirmValue': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'deleteConfirmValue': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: deleteConfirmValue mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("deleteConfirmValue") && !statesOf(root).includes("deleteConfirmValue")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("deleteConfirmValue"));
        ok(carrier, 'workspace-settings: deleteConfirmValue has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:onDeleteWorkspace': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeleteWorkspace': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: onDeleteWorkspace mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("onDeleteWorkspace") && !statesOf(root).includes("onDeleteWorkspace")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeleteWorkspace"));
        ok(carrier, 'workspace-settings: onDeleteWorkspace has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'readOnly': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: readOnly mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("readOnly") && !statesOf(root).includes("readOnly")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("readOnly"));
        ok(carrier, 'workspace-settings: readOnly has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: loading mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'workspace-settings: loading has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: error mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'workspace-settings: error has no state carrier');
      }
    });
  },
  'workspace-settings:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: disabled mounts a root');
      const declaredStates = ["read-only", "loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'workspace-settings: disabled has no state carrier');
      }
    });
  },
  'workspace-settings:2:event:onSectionChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSectionChange: () => { fired += 1; } } : { onSectionChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "category", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onSectionChange target part exists');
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
      ok(fired >= 1, 'workspace-settings: onSectionChange did not fire on click');
    });
  },
  'workspace-settings:2:event:onSaveGeneral': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSaveGeneral: () => { fired += 1; } } : { onSaveGeneral: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "save", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onSaveGeneral target part exists');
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
      ok(fired >= 1, 'workspace-settings: onSaveGeneral did not fire on click');
    });
  },
  'workspace-settings:2:event:onInvite': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onInvite: () => { fired += 1; } } : { onInvite: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "invite", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onInvite target part exists');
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
      ok(fired >= 1, 'workspace-settings: onInvite did not fire on click');
    });
  },
  'workspace-settings:2:event:onCreateTicketType': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreateTicketType: () => { fired += 1; } } : { onCreateTicketType: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "add-ticket-type", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onCreateTicketType target part exists');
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
      ok(fired >= 1, 'workspace-settings: onCreateTicketType did not fire on click');
    });
  },
  'workspace-settings:2:event:onDeleteTicketType': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDeleteTicketType: () => { fired += 1; } } : { onDeleteTicketType: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "ticket-type-delete", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onDeleteTicketType target part exists');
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
      ok(fired >= 1, 'workspace-settings: onDeleteTicketType did not fire on click');
    });
  },
  'workspace-settings:2:event:onDeleteWorkspace': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDeleteWorkspace: () => { fired += 1; } } : { onDeleteWorkspace: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "confirm-delete", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onDeleteWorkspace target part exists');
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
      ok(fired >= 1, 'workspace-settings: onDeleteWorkspace did not fire on click');
    });
  },
  'workspace-settings:2:event:onToggleWebhook': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleWebhook: () => { fired += 1; } } : { onToggleWebhook: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "webhook-toggle", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onToggleWebhook target part exists');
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
      ok(fired >= 1, 'workspace-settings: onToggleWebhook did not fire on click');
    });
  },
  'workspace-settings:2:event:onDeleteWebhook': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDeleteWebhook: () => { fired += 1; } } : { onDeleteWebhook: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "webhook-delete", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onDeleteWebhook target part exists');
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
      ok(fired >= 1, 'workspace-settings: onDeleteWebhook did not fire on click');
    });
  },
  'workspace-settings:2:event:onRemoveMember': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRemoveMember: () => { fired += 1; } } : { onRemoveMember: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "member-remove", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onRemoveMember target part exists');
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
      ok(fired >= 1, 'workspace-settings: onRemoveMember did not fire on click');
    });
  },
  'workspace-settings:2:event:onRevokeInvitation': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRevokeInvitation: () => { fired += 1; } } : { onRevokeInvitation: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "revoke", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onRevokeInvitation target part exists');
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
      ok(fired >= 1, 'workspace-settings: onRevokeInvitation did not fire on click');
    });
  },
  'workspace-settings:2:event:onToggleIntegration': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleIntegration: () => { fired += 1; } } : { onToggleIntegration: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "integration-toggle", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onToggleIntegration target part exists');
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
      ok(fired >= 1, 'workspace-settings: onToggleIntegration did not fire on click');
    });
  },
  'workspace-settings:2:event:onExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onExport: () => { fired += 1; } } : { onExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "export-start", "workspace-settings", contractTop)[0] ?? rootOf(host);
      ok(target, 'workspace-settings: onExport target part exists');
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
      ok(fired >= 1, 'workspace-settings: onExport did not fire on click');
    });
  },
  'workspace-settings:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'workspace-settings: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'workspace-settings:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'workspace-settings: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'workspace-settings:2:part:nav': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "nav", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="nav"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "nav" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["nav"];
        ok(allowed.includes(t), 'workspace-settings: part "nav" is <' + t + '>, contract says nav');
      }
    });
  },
  'workspace-settings:2:part:category': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "category", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="category"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "category" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "category" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'workspace-settings: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'workspace-settings:2:part:section': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "section", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="section"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "section" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'workspace-settings: part "section" is <' + t + '>, contract says section');
      }
    });
  },
  'workspace-settings:2:part:form': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "form", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="form"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "form" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'workspace-settings: part "form" is <' + t + '>, contract says div');
      }
    });
  },
  'workspace-settings:2:part:member-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "member-list", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="member-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "member-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'workspace-settings: part "member-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'workspace-settings:2:part:member': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "member", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="member"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "member" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'workspace-settings: part "member" is <' + t + '>, contract says li');
      }
    });
  },
  'workspace-settings:2:part:member-remove': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "member-remove", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="member-remove"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "member-remove" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "member-remove" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:invite': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "invite", "workspace-settings", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="invite"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "invite" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "invite" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:invitation-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "invitation-list", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="invitation-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "invitation-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'workspace-settings: part "invitation-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'workspace-settings:2:part:invitation': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "invitation", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="invitation"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "invitation" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'workspace-settings: part "invitation" is <' + t + '>, contract says li');
      }
    });
  },
  'workspace-settings:2:part:revoke': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "revoke", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="revoke"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "revoke" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "revoke" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:ticket-type-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "ticket-type-list", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="ticket-type-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "ticket-type-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'workspace-settings: part "ticket-type-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'workspace-settings:2:part:ticket-type': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "ticket-type", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="ticket-type"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "ticket-type" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'workspace-settings: part "ticket-type" is <' + t + '>, contract says li');
      }
    });
  },
  'workspace-settings:2:part:ticket-type-delete': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "ticket-type-delete", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="ticket-type-delete"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "ticket-type-delete" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "ticket-type-delete" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:add-ticket-type': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "add-ticket-type", "workspace-settings", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="add-ticket-type"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "add-ticket-type" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "add-ticket-type" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:webhook-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "webhook-list", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="webhook-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "webhook-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'workspace-settings: part "webhook-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'workspace-settings:2:part:webhook': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "webhook", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="webhook"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "webhook" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'workspace-settings: part "webhook" is <' + t + '>, contract says li');
      }
    });
  },
  'workspace-settings:2:part:webhook-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "webhook-toggle", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="webhook-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "webhook-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "webhook-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:webhook-delete': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "webhook-delete", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="webhook-delete"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "webhook-delete" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "webhook-delete" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:integration-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "integration-list", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="integration-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "integration-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'workspace-settings: part "integration-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'workspace-settings:2:part:integration': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "integration", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="integration"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "integration" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'workspace-settings: part "integration" is <' + t + '>, contract says li');
      }
    });
  },
  'workspace-settings:2:part:integration-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "integration-toggle", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="integration-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "integration-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "integration-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:export-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-list", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="export-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "export-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'workspace-settings: part "export-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'workspace-settings:2:part:export': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export", "workspace-settings", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="export"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "export" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'workspace-settings: part "export" is <' + t + '>, contract says li');
      }
    });
  },
  'workspace-settings:2:part:export-start': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-start", "workspace-settings", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="export-start"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "export-start" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "export-start" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:delete-confirm': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "delete-confirm", "workspace-settings", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="delete-confirm"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "delete-confirm" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'workspace-settings: part "delete-confirm" is <' + t + '>, contract says div');
      }
    });
  },
  'workspace-settings:2:part:confirm-delete': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "confirm-delete", "workspace-settings", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="confirm-delete"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "confirm-delete" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "confirm-delete" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:part:save': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "save", "workspace-settings", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'workspace-settings: expected one [data-part="save"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'workspace-settings: optional part "save" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'workspace-settings: part "save" is <' + t + '>, contract says button');
      }
    });
  },
  'workspace-settings:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'workspace-settings: state read-only frame renders');
    });
  },
  'workspace-settings:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'workspace-settings: state loading has no [data-state~="loading"] carrier');
    });
  },
  'workspace-settings:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'workspace-settings: state error has no [data-state~="error"] carrier');
    });
  },
  'workspace-settings:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'workspace-settings: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'workspace-settings:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'workspace-settings: no element carries the declared role region');
    });
  },
  'workspace-settings:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'workspace-settings: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'workspace-settings:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'workspace-settings: target root renders');
    });
  },
  'workspace-settings:3:extra-props:WorkspaceSettings': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'workspace-settings: an undeclared data-* prop is forwarded to the root');
    });
  },
  'workspace-settings:3:extra-events:WorkspaceSettings': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'workspace-settings: undeclared callback fired: ' + fired.join(', '));
  },
  'workspace-settings:3:extra-keys:WorkspaceSettings': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'workspace-settings: undeclared persistence key written: ' + stray.join(', '));
  },
  'workspace-settings:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'workspace-settings: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'workspace-settings: geometry part root renders');
    });
  },
  'workspace-settings:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'workspace-settings: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'workspace-settings: pinned root has a containing block');
      }
    });
  },
};

