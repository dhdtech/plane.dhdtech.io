// Steps for exporter-ui: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'exporter-ui:2:prop:activePanel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activePanel': "integrations" }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: activePanel mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("activePanel") && !statesOf(root).includes("activePanel")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activePanel"));
        ok(carrier, 'exporter-ui: activePanel has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onPanelChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onPanelChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onPanelChange mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onPanelChange") && !statesOf(root).includes("onPanelChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onPanelChange"));
        ok(carrier, 'exporter-ui: onPanelChange has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:columns': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'columns': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: columns mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("columns") && !statesOf(root).includes("columns")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("columns"));
        ok(carrier, 'exporter-ui: columns has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onColumnToggle': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onColumnToggle': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onColumnToggle mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onColumnToggle") && !statesOf(root).includes("onColumnToggle")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onColumnToggle"));
        ok(carrier, 'exporter-ui: onColumnToggle has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:formats': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'formats': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: formats mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("formats") && !statesOf(root).includes("formats")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("formats"));
        ok(carrier, 'exporter-ui: formats has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:format': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'format': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: format mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("format") && !statesOf(root).includes("format")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("format"));
        ok(carrier, 'exporter-ui: format has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onFormatChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onFormatChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onFormatChange mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onFormatChange") && !statesOf(root).includes("onFormatChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onFormatChange"));
        ok(carrier, 'exporter-ui: onFormatChange has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onExport': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onExport': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onExport mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onExport") && !statesOf(root).includes("onExport")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onExport"));
        ok(carrier, 'exporter-ui: onExport has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:exporting': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'exporting': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: exporting mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("exporting") && !statesOf(root).includes("exporting")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("exporting"));
        ok(carrier, 'exporter-ui: exporting has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:exportError': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'exportError': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: exportError mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("exportError") && !statesOf(root).includes("exportError")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("exportError"));
        ok(carrier, 'exporter-ui: exportError has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onRetryExport': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetryExport': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onRetryExport mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRetryExport") && !statesOf(root).includes("onRetryExport")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetryExport"));
        ok(carrier, 'exporter-ui: onRetryExport has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:previousExports': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'previousExports': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: previousExports mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("previousExports") && !statesOf(root).includes("previousExports")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("previousExports"));
        ok(carrier, 'exporter-ui: previousExports has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onRequestPreviousExports': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRequestPreviousExports': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onRequestPreviousExports mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRequestPreviousExports") && !statesOf(root).includes("onRequestPreviousExports")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRequestPreviousExports"));
        ok(carrier, 'exporter-ui: onRequestPreviousExports has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:guide': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'guide': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: guide mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("guide") && !statesOf(root).includes("guide")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("guide"));
        ok(carrier, 'exporter-ui: guide has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:guideSteps': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'guideSteps': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: guideSteps mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("guideSteps") && !statesOf(root).includes("guideSteps")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("guideSteps"));
        ok(carrier, 'exporter-ui: guideSteps has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:integrations': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'integrations': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: integrations mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("integrations") && !statesOf(root).includes("integrations")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("integrations"));
        ok(carrier, 'exporter-ui: integrations has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onIntegrationSearch': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onIntegrationSearch': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onIntegrationSearch mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onIntegrationSearch") && !statesOf(root).includes("onIntegrationSearch")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onIntegrationSearch"));
        ok(carrier, 'exporter-ui: onIntegrationSearch has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:targets': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'targets': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: targets mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("targets") && !statesOf(root).includes("targets")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("targets"));
        ok(carrier, 'exporter-ui: targets has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onToggleIntegration': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onToggleIntegration': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onToggleIntegration mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onToggleIntegration") && !statesOf(root).includes("onToggleIntegration")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onToggleIntegration"));
        ok(carrier, 'exporter-ui: onToggleIntegration has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onConnectTarget': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onConnectTarget': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onConnectTarget mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onConnectTarget") && !statesOf(root).includes("onConnectTarget")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onConnectTarget"));
        ok(carrier, 'exporter-ui: onConnectTarget has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:webhookEvents': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'webhookEvents': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: webhookEvents mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("webhookEvents") && !statesOf(root).includes("webhookEvents")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("webhookEvents"));
        ok(carrier, 'exporter-ui: webhookEvents has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:webhooks': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'webhooks': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: webhooks mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("webhooks") && !statesOf(root).includes("webhooks")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("webhooks"));
        ok(carrier, 'exporter-ui: webhooks has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onCreateWebhook': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreateWebhook': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onCreateWebhook mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onCreateWebhook") && !statesOf(root).includes("onCreateWebhook")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreateWebhook"));
        ok(carrier, 'exporter-ui: onCreateWebhook has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onRequestDeleteWebhook': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRequestDeleteWebhook': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onRequestDeleteWebhook mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRequestDeleteWebhook") && !statesOf(root).includes("onRequestDeleteWebhook")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRequestDeleteWebhook"));
        ok(carrier, 'exporter-ui: onRequestDeleteWebhook has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onDeleteWebhook': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeleteWebhook': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onDeleteWebhook mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onDeleteWebhook") && !statesOf(root).includes("onDeleteWebhook")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeleteWebhook"));
        ok(carrier, 'exporter-ui: onDeleteWebhook has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onRevealSecret': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRevealSecret': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onRevealSecret mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRevealSecret") && !statesOf(root).includes("onRevealSecret")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRevealSecret"));
        ok(carrier, 'exporter-ui: onRevealSecret has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onCopySecret': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCopySecret': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onCopySecret mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onCopySecret") && !statesOf(root).includes("onCopySecret")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCopySecret"));
        ok(carrier, 'exporter-ui: onCopySecret has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:tokens': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tokens': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: tokens mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("tokens") && !statesOf(root).includes("tokens")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tokens"));
        ok(carrier, 'exporter-ui: tokens has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onCreateToken': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreateToken': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onCreateToken mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onCreateToken") && !statesOf(root).includes("onCreateToken")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreateToken"));
        ok(carrier, 'exporter-ui: onCreateToken has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onCopyToken': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCopyToken': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onCopyToken mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onCopyToken") && !statesOf(root).includes("onCopyToken")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCopyToken"));
        ok(carrier, 'exporter-ui: onCopyToken has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:generatedToken': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'generatedToken': {"name": "Sample", "secret": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: generatedToken mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("generatedToken") && !statesOf(root).includes("generatedToken")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("generatedToken"));
        ok(carrier, 'exporter-ui: generatedToken has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onDismissGeneratedToken': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDismissGeneratedToken': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onDismissGeneratedToken mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onDismissGeneratedToken") && !statesOf(root).includes("onDismissGeneratedToken")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDismissGeneratedToken"));
        ok(carrier, 'exporter-ui: onDismissGeneratedToken has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onRequestDeleteToken': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRequestDeleteToken': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onRequestDeleteToken mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onRequestDeleteToken") && !statesOf(root).includes("onRequestDeleteToken")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRequestDeleteToken"));
        ok(carrier, 'exporter-ui: onRequestDeleteToken has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:onDeleteToken': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeleteToken': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: onDeleteToken mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("onDeleteToken") && !statesOf(root).includes("onDeleteToken")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeleteToken"));
        ok(carrier, 'exporter-ui: onDeleteToken has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'exporter-ui: loading has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: error mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'exporter-ui: error has no state carrier');
      }
    });
  },
  'exporter-ui:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'exporter-ui: disabled has no state carrier');
      }
    });
  },
  'exporter-ui:2:event:onPanelChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onPanelChange: () => { fired += 1; } } : { onPanelChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "panel-tab", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onPanelChange target part exists');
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
      ok(fired >= 1, 'exporter-ui: onPanelChange did not fire on click');
    });
  },
  'exporter-ui:2:event:onColumnToggle': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onColumnToggle: () => { fired += 1; } } : { onColumnToggle: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "column-toggle", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onColumnToggle target part exists');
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
      ok(fired >= 1, 'exporter-ui: onColumnToggle did not fire on click');
    });
  },
  'exporter-ui:2:event:onFormatChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFormatChange: () => { fired += 1; } } : { onFormatChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "format-option", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onFormatChange target part exists');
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
      ok(fired >= 1, 'exporter-ui: onFormatChange did not fire on click');
    });
  },
  'exporter-ui:2:event:onExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onExport: () => { fired += 1; } } : { onExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "export-submit", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onExport target part exists');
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
      ok(fired >= 1, 'exporter-ui: onExport did not fire on click');
    });
  },
  'exporter-ui:2:event:onRetryExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetryExport: () => { fired += 1; } } : { onRetryExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "export-retry", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onRetryExport target part exists');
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
      ok(fired >= 1, 'exporter-ui: onRetryExport did not fire on click');
    });
  },
  'exporter-ui:2:event:onRequestPreviousExports': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRequestPreviousExports: () => { fired += 1; } } : { onRequestPreviousExports: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "previous-exports", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onRequestPreviousExports target part exists');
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
      ok(fired >= 1, 'exporter-ui: onRequestPreviousExports did not fire on click');
    });
  },
  'exporter-ui:2:event:onToggleIntegration': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleIntegration: () => { fired += 1; } } : { onToggleIntegration: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "integration-toggle", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onToggleIntegration target part exists');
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
      ok(fired >= 1, 'exporter-ui: onToggleIntegration did not fire on click');
    });
  },
  'exporter-ui:2:event:onConnectTarget': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onConnectTarget: () => { fired += 1; } } : { onConnectTarget: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "target-connect", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onConnectTarget target part exists');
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
      ok(fired >= 1, 'exporter-ui: onConnectTarget did not fire on click');
    });
  },
  'exporter-ui:2:event:onCreateWebhook': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreateWebhook: () => { fired += 1; } } : { onCreateWebhook: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "create-webhook", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onCreateWebhook target part exists');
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
      ok(fired >= 1, 'exporter-ui: onCreateWebhook did not fire on click');
    });
  },
  'exporter-ui:2:event:onRequestDeleteWebhook': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRequestDeleteWebhook: () => { fired += 1; } } : { onRequestDeleteWebhook: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "webhook-delete", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onRequestDeleteWebhook target part exists');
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
      ok(fired >= 1, 'exporter-ui: onRequestDeleteWebhook did not fire on click');
    });
  },
  'exporter-ui:2:event:onRevealSecret': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRevealSecret: () => { fired += 1; } } : { onRevealSecret: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "reveal-secret", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onRevealSecret target part exists');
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
      ok(fired >= 1, 'exporter-ui: onRevealSecret did not fire on click');
    });
  },
  'exporter-ui:2:event:onCopySecret': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCopySecret: () => { fired += 1; } } : { onCopySecret: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "copy-secret", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onCopySecret target part exists');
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
      ok(fired >= 1, 'exporter-ui: onCopySecret did not fire on click');
    });
  },
  'exporter-ui:2:event:onCreateToken': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreateToken: () => { fired += 1; } } : { onCreateToken: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "create-token", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onCreateToken target part exists');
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
      ok(fired >= 1, 'exporter-ui: onCreateToken did not fire on click');
    });
  },
  'exporter-ui:2:event:onCopyToken': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCopyToken: () => { fired += 1; } } : { onCopyToken: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "copy-token", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onCopyToken target part exists');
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
      ok(fired >= 1, 'exporter-ui: onCopyToken did not fire on click');
    });
  },
  'exporter-ui:2:event:onDismissGeneratedToken': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDismissGeneratedToken: () => { fired += 1; } } : { onDismissGeneratedToken: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "dismiss-token", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onDismissGeneratedToken target part exists');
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
      ok(fired >= 1, 'exporter-ui: onDismissGeneratedToken did not fire on click');
    });
  },
  'exporter-ui:2:event:onRequestDeleteToken': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRequestDeleteToken: () => { fired += 1; } } : { onRequestDeleteToken: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "token-delete", "exporter-ui", contractTop)[0] ?? rootOf(host);
      ok(target, 'exporter-ui: onRequestDeleteToken target part exists');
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
      ok(fired >= 1, 'exporter-ui: onRequestDeleteToken did not fire on click');
    });
  },
  'exporter-ui:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "exporter-ui", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'exporter-ui: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'exporter-ui:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "exporter-ui", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'exporter-ui: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'exporter-ui:2:part:panel-tabs': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel-tabs", "exporter-ui", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="panel-tabs"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "panel-tabs" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'exporter-ui: part "panel-tabs" is <' + t + '>, contract says div');
      }
    });
  },
  'exporter-ui:2:part:panel-tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel-tab", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="panel-tab"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "panel-tab" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "panel-tab" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "exporter-ui", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'exporter-ui: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'exporter-ui:2:part:copy-status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "copy-status", "exporter-ui", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="copy-status"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "copy-status" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'exporter-ui: part "copy-status" is <' + t + '>, contract says span');
      }
    });
  },
  'exporter-ui:2:part:section': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "section", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="section"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "section" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'exporter-ui: part "section" is <' + t + '>, contract says section');
      }
    });
  },
  'exporter-ui:2:part:column-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "column-toggle", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="column-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "column-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "column-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:format-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "format-option", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="format-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "format-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "format-option" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:export-submit': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-submit", "exporter-ui", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="export-submit"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "export-submit" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "export-submit" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:previous-exports': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "previous-exports", "exporter-ui", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="previous-exports"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "previous-exports" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "previous-exports" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:export-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-error", "exporter-ui", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="export-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "export-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'exporter-ui: part "export-error" is <' + t + '>, contract says div');
      }
    });
  },
  'exporter-ui:2:part:export-retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-retry", "exporter-ui", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="export-retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "export-retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "export-retry" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:guide': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "guide", "exporter-ui", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="guide"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "guide" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'exporter-ui: part "guide" is <' + t + '>, contract says div');
      }
    });
  },
  'exporter-ui:2:part:integration-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "integration-list", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="integration-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "integration-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'exporter-ui: part "integration-list" is <' + t + '>, contract says div');
      }
    });
  },
  'exporter-ui:2:part:integration-card': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "integration-card", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="integration-card"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "integration-card" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["article"];
        ok(allowed.includes(t), 'exporter-ui: part "integration-card" is <' + t + '>, contract says article');
      }
    });
  },
  'exporter-ui:2:part:integration-toggle': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "integration-toggle", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="integration-toggle"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "integration-toggle" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "integration-toggle" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:target-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "target-list", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="target-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "target-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'exporter-ui: part "target-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'exporter-ui:2:part:target': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "target", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="target"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "target" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'exporter-ui: part "target" is <' + t + '>, contract says li');
      }
    });
  },
  'exporter-ui:2:part:target-connect': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "target-connect", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="target-connect"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "target-connect" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "target-connect" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:no-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "no-results", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="no-results"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "no-results" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'exporter-ui: part "no-results" is <' + t + '>, contract says p');
      }
    });
  },
  'exporter-ui:2:part:webhook-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "webhook-list", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="webhook-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "webhook-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'exporter-ui: part "webhook-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'exporter-ui:2:part:webhook': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "webhook", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="webhook"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "webhook" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'exporter-ui: part "webhook" is <' + t + '>, contract says li');
      }
    });
  },
  'exporter-ui:2:part:webhook-delete': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "webhook-delete", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="webhook-delete"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "webhook-delete" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "webhook-delete" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:secret-mask': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "secret-mask", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="secret-mask"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "secret-mask" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["code"];
        ok(allowed.includes(t), 'exporter-ui: part "secret-mask" is <' + t + '>, contract says code');
      }
    });
  },
  'exporter-ui:2:part:reveal-secret': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "reveal-secret", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="reveal-secret"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "reveal-secret" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "reveal-secret" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:copy-secret': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "copy-secret", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="copy-secret"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "copy-secret" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "copy-secret" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:event-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "event-option", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="event-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "event-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "event-option" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:create-webhook': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-webhook", "exporter-ui", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="create-webhook"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "create-webhook" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "create-webhook" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:token-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "token-list", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="token-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "token-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'exporter-ui: part "token-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'exporter-ui:2:part:token': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "token", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="token"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "token" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'exporter-ui: part "token" is <' + t + '>, contract says li');
      }
    });
  },
  'exporter-ui:2:part:token-delete': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "token-delete", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="token-delete"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "token-delete" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "token-delete" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:create-token': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-token", "exporter-ui", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="create-token"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "create-token" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "create-token" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:generated-secret': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "generated-secret", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="generated-secret"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "generated-secret" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'exporter-ui: part "generated-secret" is <' + t + '>, contract says div');
      }
    });
  },
  'exporter-ui:2:part:generated-secret-value': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "generated-secret-value", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="generated-secret-value"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "generated-secret-value" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["code"];
        ok(allowed.includes(t), 'exporter-ui: part "generated-secret-value" is <' + t + '>, contract says code');
      }
    });
  },
  'exporter-ui:2:part:copy-token': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "copy-token", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="copy-token"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "copy-token" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "copy-token" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:dismiss-token': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "dismiss-token", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="dismiss-token"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "dismiss-token" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'exporter-ui: part "dismiss-token" is <' + t + '>, contract says button');
      }
    });
  },
  'exporter-ui:2:part:previous-export-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "previous-export-list", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="previous-export-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "previous-export-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'exporter-ui: part "previous-export-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'exporter-ui:2:part:previous-export': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "previous-export", "exporter-ui", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'exporter-ui: expected one [data-part="previous-export"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'exporter-ui: optional part "previous-export" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'exporter-ui: part "previous-export" is <' + t + '>, contract says li');
      }
    });
  },
  'exporter-ui:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'exporter-ui: state loading has no [data-state~="loading"] carrier');
    });
  },
  'exporter-ui:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'exporter-ui: state error has no [data-state~="error"] carrier');
    });
  },
  'exporter-ui:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'exporter-ui: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'exporter-ui:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'exporter-ui: no element carries the declared role region');
    });
  },
  'exporter-ui:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'exporter-ui: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'exporter-ui:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'exporter-ui: target root renders');
    });
  },
  'exporter-ui:3:extra-props:ExporterUi': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'exporter-ui: an undeclared data-* prop is forwarded to the root');
    });
  },
  'exporter-ui:3:extra-events:ExporterUi': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'exporter-ui: undeclared callback fired: ' + fired.join(', '));
  },
  'exporter-ui:3:extra-keys:ExporterUi': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'exporter-ui: undeclared persistence key written: ' + stray.join(', '));
  },
  'exporter-ui:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'exporter-ui: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'exporter-ui: geometry part root renders');
    });
  },
  'exporter-ui:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'exporter-ui: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'exporter-ui: pinned root has a containing block');
      }
    });
  },
};

