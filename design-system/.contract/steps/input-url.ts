// Steps for input-url: one per prose fact. Each step asserts the fact its own case states -- an unfilled step FAILS.
import { act } from 'react';
import type { Env, Step } from '../runtime';

// --- the frame's own reads ---------------------------------------------------------------------------------
const all = <T extends Element>(root: ParentNode, sel: string): T[] => Array.from(root.querySelectorAll<T>(sel));
const first = <T extends Element>(root: ParentNode, sel: string, what: string): T => {
  const found = all<T>(root, sel);
  if (found.length === 0) throw new Error(`no ${what} (${sel})`);
  return found[0] as T;
};
const part = <T extends HTMLElement>(host: HTMLElement, name: string): T =>
  first<T>(host, `[data-part="${name}"]`, `${name} part`);
const partNames = (host: HTMLElement): string[] =>
  [...new Set(all<HTMLElement>(host, '[data-part]').map((e) => e.getAttribute('data-part') ?? ''))].sort();
const stateTokens = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

// React 19's value tracker de-duplicates a plain `el.value = text`: the prototype setter is the write the
// platform itself makes, so the component actually observes the change.
const typeInto = async (el: HTMLInputElement, text: string): Promise<void> => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
// React 19 maps onBlur to the bubbling `focusout` event -- the write that takes the field out of focus.
const leave = async (el: HTMLElement): Promise<void> => {
  await act(async () => {
    el.focus();
    el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    el.blur();
  });
};

const withMount = async <T>(env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => T | Promise<T>): Promise<T> => {
  const m = await env.mount(args);
  try {
    return await body(m.host);
  } finally {
    await m.unmount();
  }
};

export const steps: Record<string, Step> = {
  // {"when":"the control receives input","observe":"onChange fires with the next text and the control renders the value handed back"}
  'input-url:2:prop:value': async (c, env) => {
    const seen: string[] = [];
    await withMount(env, { onChange: (v: string) => seen.push(v) }, async (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      await typeInto(control, 'https://example.com/next');
      const handed = seen.at(-1);
      if (handed !== 'https://example.com/next') throw new Error(`${c.id}: onChange fired with ${String(handed)}`);
      if (control.value !== handed) throw new Error(`${c.id}: the control renders ${control.value}, not the value handed back`);
    });
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-url:2:prop:label': async (c, env) => {
    await withMount(env, { label: 'Website' }, (host) => {
      const label = part<HTMLLabelElement>(host, 'label');
      const control = part<HTMLInputElement>(host, 'control');
      if (label.tagName !== 'LABEL') throw new Error(`${c.id}: the label part is a <${label.tagName.toLowerCase()}>`);
      if (label.htmlFor !== control.id) throw new Error(`${c.id}: the label's for (${label.htmlFor}) does not name the control's id (${control.id})`);
      if ((label.textContent ?? '').trim() !== 'Website') throw new Error(`${c.id}: the label reads "${label.textContent}", not the label prop`);
    });
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-url:2:prop:helper': async (c, env) => {
    await withMount(env, { helper: 'The public page for this workspace' }, (host) => {
      const helper = part<HTMLElement>(host, 'helper');
      const control = part<HTMLInputElement>(host, 'control');
      if (!(helper.textContent ?? '').includes('The public page for this workspace')) throw new Error(`${c.id}: the helper renders "${helper.textContent}"`);
      if (control.getAttribute('aria-describedby') !== helper.id) throw new Error(`${c.id}: aria-describedby (${control.getAttribute('aria-describedby')}) does not point at the helper (${helper.id})`);
    });
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-url:2:prop:error': async (c, env) => {
    await withMount(env, { error: 'That domain could not be reached' }, (host) => {
      const helper = part<HTMLElement>(host, 'helper');
      const control = part<HTMLInputElement>(host, 'control');
      if (control.getAttribute('aria-invalid') !== 'true') throw new Error(`${c.id}: the control does not carry aria-invalid=true`);
      if (helper.getAttribute('data-tone') !== 'error') throw new Error(`${c.id}: the helper tone is ${helper.getAttribute('data-tone')}`);
      if (!(helper.textContent ?? '').includes('That domain could not be reached')) throw new Error(`${c.id}: the helper does not render the error message`);
    });
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-url:2:prop:success': async (c, env) => {
    await withMount(env, { success: 'Saved!' }, (host) => {
      // The entry declares no `status` part, so the fact's own fallback holds: the HELPER renders it.
      const helper = part<HTMLElement>(host, 'helper');
      const control = part<HTMLInputElement>(host, 'control');
      if (!(helper.textContent ?? '').includes('Saved!')) throw new Error(`${c.id}: the helper does not render the success message`);
      if (helper.getAttribute('data-tone') !== 'success') throw new Error(`${c.id}: the helper tone is ${helper.getAttribute('data-tone')}`);
      if (helper.querySelector('[role="status"]') === null) throw new Error(`${c.id}: the success message is not announced`);
      if (control.getAttribute('aria-describedby') !== helper.id) throw new Error(`${c.id}: aria-describedby does not point at the helper while the success shows`);
    });
  },
  // {"when":"disabled=true","observe":"the control is not focusable and emits no onChange"}
  'input-url:2:prop:disabled': async (c, env) => {
    const seen: string[] = [];
    await withMount(env, { disabled: true, value: 'https://example.com', onChange: (v: string) => seen.push(v) }, async (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      if (!control.disabled) throw new Error(`${c.id}: the control is not disabled`);
      await act(async () => control.focus());
      if (host.ownerDocument.activeElement === control) throw new Error(`${c.id}: a disabled control is focusable`);
      await typeInto(control, 'https://example.com/x');
      if (seen.length !== 0) throw new Error(`${c.id}: a disabled control emitted onChange`);
    });
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-url:2:prop:required': async (c, env) => {
    await withMount(env, { required: true, value: null }, async (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      const helper = part<HTMLElement>(host, 'helper');
      await leave(control);
      if (control.getAttribute('aria-invalid') !== 'true') throw new Error(`${c.id}: an empty required field is not aria-invalid`);
      if (!(helper.textContent ?? '').includes('This field is required')) throw new Error(`${c.id}: the required message is not shown`);
      // The submit that cannot run: the invalid node makes the platform (and the shared guard) refuse it.
      const doc = host.ownerDocument;
      const root = part<HTMLElement>(host, 'root');
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', () => {
        ran = true;
      });
      host.append(form);
      form.append(root);
      const submit = new Event('submit', { bubbles: true, cancelable: true });
      form.dispatchEvent(submit);
      if (!submit.defaultPrevented) throw new Error(`${c.id}: the invalid field allowed the submit`);
      if (ran) throw new Error(`${c.id}: the submit handler ran on an invalid field`);
      host.append(root);
      form.remove();
    });
  },
  // {"via":"change","on":"control"}
  'input-url:2:event:onChange': async (c, env) => {
    const seen: string[] = [];
    await withMount(env, { onChange: (v: string) => seen.push(v) }, async (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      await typeInto(control, 'https://example.org');
      if (seen.at(-1) !== 'https://example.org') throw new Error(`${c.id}: changing the control did not fire onChange with the new value (${String(seen.at(-1))})`);
    });
  },
  // {"element":"label","multiplicity":"one"}
  'input-url:2:part:label': async (c, env) => {
    await withMount(env, env.args, (host) => {
      const labels = all<HTMLElement>(host, '[data-part="label"]');
      if (labels.length !== 1) throw new Error(`${c.id}: ${labels.length} label parts, expected one`);
      if ((labels[0] as HTMLElement).tagName !== 'LABEL') throw new Error(`${c.id}: the label part is a <${(labels[0] as HTMLElement).tagName.toLowerCase()}>, not a <label>`);
    });
  },
  // {"element":"input[type=url][inputmode=url]","multiplicity":"one"}
  'input-url:2:part:control': async (c, env) => {
    await withMount(env, env.args, (host) => {
      const controls = all<HTMLInputElement>(host, '[data-part="control"]');
      if (controls.length !== 1) throw new Error(`${c.id}: ${controls.length} control parts, expected one`);
      const control = controls[0] as HTMLInputElement;
      if (control.tagName !== 'INPUT') throw new Error(`${c.id}: the control part is a <${control.tagName.toLowerCase()}>`);
      if (control.getAttribute('type') !== 'url') throw new Error(`${c.id}: the control's type is ${control.getAttribute('type')}`);
      if (control.getAttribute('inputmode') !== 'url') throw new Error(`${c.id}: the control's inputmode is ${control.getAttribute('inputmode')}`);
    });
  },
  // {"part":"control","element":"input[type=url][inputmode=url]","attr":"type=url"}
  'input-url:2:attr:control[type=url]': async (c, env) => {
    await withMount(env, env.args, (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      if (control.getAttribute('type') !== 'url') throw new Error(`${c.id}: the control's type is ${control.getAttribute('type')}, not url`);
    });
  },
  // {"part":"control","element":"input[type=url][inputmode=url]","attr":"inputmode=url"}
  'input-url:2:attr:control[inputmode=url]': async (c, env) => {
    await withMount(env, env.args, (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      if (control.getAttribute('inputmode') !== 'url') throw new Error(`${c.id}: the control's inputmode is ${control.getAttribute('inputmode')}, not url`);
    });
  },
  // {"element":"p","multiplicity":"one"}
  'input-url:2:part:helper': async (c, env) => {
    await withMount(env, env.args, (host) => {
      const helpers = all<HTMLElement>(host, '[data-part="helper"]');
      if (helpers.length !== 1) throw new Error(`${c.id}: ${helpers.length} helper parts, expected one`);
      if ((helpers[0] as HTMLElement).tagName !== 'P') throw new Error(`${c.id}: the helper part is a <${(helpers[0] as HTMLElement).tagName.toLowerCase()}>, not a <p>`);
    });
  },
  // {"element":"span","multiplicity":"many"}
  'input-url:2:part:affix': async (c, env) => {
    // The affix is the completion ghost, drawn only where the reader has not written the scheme yet: an
    // empty field ghosts the whole scheme, so this is the frame that carries the affix parts.
    await withMount(env, {}, (host) => {
      const affixes = all<HTMLElement>(host, '[data-part="affix"]');
      if (affixes.length < 1) throw new Error(`${c.id}: no affix part in the frame that ghosts the scheme`);
      for (const affix of affixes) {
        if (affix.tagName !== 'SPAN') throw new Error(`${c.id}: an affix part is a <${affix.tagName.toLowerCase()}>, not a <span>`);
      }
    });
  },
  // null
  'input-url:2:state:disabled': async (c, env) => {
    await withMount(env, { disabled: true }, (host) => {
      const root = part<HTMLElement>(host, 'root');
      if (!stateTokens(root).includes('disabled')) throw new Error(`${c.id}: the root carries no data-state~="disabled"`);
    });
  },
  // null
  'input-url:2:state:invalid': async (c, env) => {
    await withMount(env, { value: null }, async (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      const root = part<HTMLElement>(host, 'root');
      await typeInto(control, 'not a url');
      await leave(control);
      if (!stateTokens(root).includes('invalid')) throw new Error(`${c.id}: the root carries no data-state~="invalid"`);
    });
  },
  // null
  'input-url:2:state:error': async (c, env) => {
    await withMount(env, { error: 'That domain could not be reached' }, (host) => {
      const root = part<HTMLElement>(host, 'root');
      if (!stateTokens(root).includes('error')) throw new Error(`${c.id}: the root carries no data-state~="error"`);
    });
  },
  // "textbox"
  'input-url:2:a11y:role': async (c, env) => {
    await withMount(env, env.args, (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      if (control.getAttribute('role') !== 'textbox') throw new Error(`${c.id}: the control's role is ${control.getAttribute('role')}`);
    });
  },
  // "moves into and out of the control"
  'input-url:2:keyboard:Tab': async (c, env) => {
    await withMount(env, { value: 'https://example.com' }, async (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      if (control.disabled) throw new Error(`${c.id}: a disabled control cannot be tabbed into`);
      if (control.tabIndex < 0) throw new Error(`${c.id}: the control is out of the tab order`);
      await act(async () => control.focus());
      if (host.ownerDocument.activeElement !== control) throw new Error(`${c.id}: Tab does not move into the control`);
      await act(async () => control.blur());
      if (host.ownerDocument.activeElement === control) throw new Error(`${c.id}: Tab does not move out of the control`);
    });
  },
  // "no motion"
  'input-url:2:motion:reducedMotion': async (c, env) => {
    await withMount(env, env.args, (host) => {
      // "no motion" under reduced motion: every transition/animation utility the frame draws must sit behind
      // `motion-safe:`, so a reduced-motion reader sees none of it.
      const unsafe = (cls: string): string[] =>
        cls.split(/\s+/).filter((t) => t !== '' && !t.startsWith('motion-safe:') && /^(transition|animate)(-|$|\[)/.test(t));
      for (const el of [host, ...all<HTMLElement>(host, '*')]) {
        const loose = unsafe(el.getAttribute('class') ?? '');
        if (loose.length) throw new Error(`${c.id}: motion outside motion-safe: ${loose.join(' ')}`);
      }
    });
  },
  // {"minW":44,"minH":44}
  'input-url:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    await withMount(env, env.args, (host) => {
      // jsdom lays nothing out, so the floor is read off the box's own declaration: the cluster draws both
      // floors and the control the height floor, all bound to --component-field-height, the token the
      // contract fills with the declared 44px.
      const height = 'min-h-[var(--component-field-height)]';
      const width = 'min-w-[var(--component-field-height)]';
      const control = part<HTMLInputElement>(host, 'control');
      const root = part<HTMLElement>(host, 'root');
      if (!control.className.includes(height)) throw new Error(`${c.id}: the control declares no ${minH}px height floor`);
      if (!root.className.includes(height) || !root.className.includes(width)) throw new Error(`${c.id}: the cluster declares no ${minW}x${minH} floor`);
    });
  },
  // null
  'input-url:3:extra-props:InputUrl': async (c, env) => {
    // The declared prop surface renders the whole declared frame on its own: no prop outside the contract's
    // set is required, and an undeclared prop drives no declared part.
    let declared: string[] = [];
    await withMount(env, { label: 'Website', helper: 'x', value: 'https://example.com' }, (host) => {
      declared = partNames(host);
    });
    await withMount(env, { label: 'Website', helper: 'x', value: 'https://example.com', madeUpProp: 'x' }, (host) => {
      const withExtra = partNames(host);
      if (declared.join(',') !== withExtra.join(',')) throw new Error(`${c.id}: an undeclared prop changed the frame's parts (${withExtra.join(', ')})`);
    });
  },
  // null
  'input-url:3:extra-events:InputUrl': async (c, env) => {
    const calls: string[] = [];
    await withMount(env, {
      onChange: () => calls.push('onChange'),
      onValueChange: () => calls.push('onValueChange'),
      onCommit: () => calls.push('onCommit'),
    }, async (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      await typeInto(control, 'https://example.com');
      await leave(control);
      if (calls.includes('onValueChange') || calls.includes('onCommit')) throw new Error(`${c.id}: an undeclared event fired (${calls.join(', ')})`);
      if (!calls.includes('onChange')) throw new Error(`${c.id}: the declared onChange did not fire`);
    });
  },
  // null
  'input-url:3:extra-keys:InputUrl': async (c, env) => {
    const seen: string[] = [];
    await withMount(env, { value: '', onChange: (v: string) => seen.push(v) }, async (host) => {
      const control = part<HTMLInputElement>(host, 'control');
      await act(async () => {
        control.focus();
        for (const key of ['ArrowDown', 'ArrowUp', 'Enter', 'Escape', 'PageDown']) {
          control.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        }
      });
      if (seen.length !== 0) throw new Error(`${c.id}: an undeclared key binding emitted onChange`);
      if (control.value !== '') throw new Error(`${c.id}: an undeclared key binding changed the value`);
    });
  },
  // {"kind":"containing-block","a":"root"}
  'input-url:geometry:containing-block': async (c, env) => {
    await withMount(env, env.args, (host) => {
      const root = part<HTMLElement>(host, 'root');
      // A pinned root resolves against its wrapper, and a wrapper with no in-flow child collapses to 0x0,
      // landing the root off-canvas. The pair fires only where the root is actually pinned.
      const position = host.ownerDocument.defaultView?.getComputedStyle(root).position ?? '';
      if (position === 'fixed' || position === 'absolute') {
        const box = root.parentElement?.getBoundingClientRect();
        if ((box?.width ?? 0) * (box?.height ?? 0) <= 0) throw new Error(`${c.id}: the containing block has no extent`);
      }
    });
  },
};
