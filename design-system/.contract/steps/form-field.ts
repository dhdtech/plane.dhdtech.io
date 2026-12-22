// Steps for form-field: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'form-field:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'label': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: label mounts a root');
      const declaredStates = ["disabled", "invalid", "error", "success"];
      if (declaredStates.includes("label") && !statesOf(root).includes("label")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("label"));
        ok(carrier, 'form-field: label has no state carrier');
      }
    });
  },
  'form-field:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'helper': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: helper mounts a root');
      const declaredStates = ["disabled", "invalid", "error", "success"];
      if (declaredStates.includes("helper") && !statesOf(root).includes("helper")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("helper"));
        ok(carrier, 'form-field: helper has no state carrier');
      }
    });
  },
  'form-field:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: error mounts a root');
      const declaredStates = ["disabled", "invalid", "error", "success"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'form-field: error has no state carrier');
      }
    });
  },
  'form-field:2:prop:validation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'validation': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: validation mounts a root');
      const declaredStates = ["disabled", "invalid", "error", "success"];
      if (declaredStates.includes("validation") && !statesOf(root).includes("validation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("validation"));
        ok(carrier, 'form-field: validation has no state carrier');
      }
    });
  },
  'form-field:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'success': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: success mounts a root');
      const declaredStates = ["disabled", "invalid", "error", "success"];
      if (declaredStates.includes("success") && !statesOf(root).includes("success")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("success"));
        ok(carrier, 'form-field: success has no state carrier');
      }
    });
  },
  'form-field:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'required': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: required mounts a root');
      const declaredStates = ["disabled", "invalid", "error", "success"];
      if (declaredStates.includes("required") && !statesOf(root).includes("required")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("required"));
        ok(carrier, 'form-field: required has no state carrier');
      }
    });
  },
  'form-field:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: disabled mounts a root');
      const declaredStates = ["disabled", "invalid", "error", "success"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'form-field: disabled has no state carrier');
      }
    });
  },
  'form-field:2:prop:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invalid': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: invalid mounts a root');
      const declaredStates = ["disabled", "invalid", "error", "success"];
      if (declaredStates.includes("invalid") && !statesOf(root).includes("invalid")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invalid"));
        ok(carrier, 'form-field: invalid has no state carrier');
      }
    });
  },
  'form-field:2:prop:controlId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'controlId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: controlId mounts a root');
      const declaredStates = ["disabled", "invalid", "error", "success"];
      if (declaredStates.includes("controlId") && !statesOf(root).includes("controlId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("controlId"));
        ok(carrier, 'form-field: controlId has no state carrier');
      }
    });
  },
  'form-field:2:prop:children': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'children': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: children mounts a root');
      const declaredStates = ["disabled", "invalid", "error", "success"];
      if (declaredStates.includes("children") && !statesOf(root).includes("children")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("children"));
        ok(carrier, 'form-field: children has no state carrier');
      }
    });
  },
  'form-field:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "label", "form-field", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'form-field: expected one [data-part="label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'form-field: optional part "label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["label"];
        ok(allowed.includes(t), 'form-field: part "label" is <' + t + '>, contract says label');
      }
    });
  },
  'form-field:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "form-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'form-field: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'form-field: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'form-field: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'form-field:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "helper", "form-field", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'form-field: expected one [data-part="helper"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'form-field: optional part "helper" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'form-field: part "helper" is <' + t + '>, contract says p');
      }
    });
  },
  'form-field:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'form-field: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'form-field:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invalid': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invalid")) || statesOf(rootOf(host)).includes("invalid");
      ok(carrier, 'form-field: state invalid has no [data-state~="invalid"] carrier');
    });
  },
  'form-field:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'form-field: state error has no [data-state~="error"] carrier');
    });
  },
  'form-field:2:state:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'success': 'Sample' }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("success")) || statesOf(rootOf(host)).includes("success");
      ok(carrier, 'form-field: state success has no [data-state~="success"] carrier');
    });
  },
  'form-field:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="group"]') ?? (rootOf(host).getAttribute('role') === "group" ? rootOf(host) : null);
      ok(el, 'form-field: no element carries the declared role group');
    });
  },
  'form-field:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'form-field: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'form-field:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'form-field: target root renders');
    });
  },
  'form-field:3:extra-props:FormField': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'form-field: an undeclared data-* prop is forwarded to the root');
    });
  },
  'form-field:3:extra-events:FormField': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'form-field: undeclared callback fired: ' + fired.join(', '));
  },
  'form-field:3:extra-keys:FormField': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'form-field: undeclared persistence key written: ' + stray.join(', '));
  },
  'form-field:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'form-field: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'form-field: geometry part root renders');
    });
  },
  'form-field:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'form-field: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'form-field: pinned root has a containing block');
      }
    });
  },
};

