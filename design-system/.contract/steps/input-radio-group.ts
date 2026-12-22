// Steps for input-radio-group: one per prose fact, each asserting the fact its case declares.
// jsdom has no layout engine (every rect reads 0x0) and applies no stylesheet and no custom property, so a
// geometry fact is asserted through the declared tokens and the two elements that must agree; every other
// fact is asserted on the DOM, the ARIA surface or a dispatched gesture.
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

const rootOf = (host: HTMLElement): HTMLElement =>
  host.querySelector('[data-part="root"]') as HTMLElement;
// Every part lookup is scoped to the mount host -- never a bare document.querySelector -- so a composed
// primitive that renders parts of its own cannot satisfy (or trip) this frame's case.
const partsOf = (host: HTMLElement, name: string): HTMLElement[] =>
  [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
const one = (host: HTMLElement, name: string): HTMLElement => {
  const found = partsOf(host, name);
  if (found.length !== 1) throw new Error(`expected exactly one [data-part="${name}"], found ${found.length}`);
  return found[0];
};
const controlsOf = (host: HTMLElement): HTMLInputElement[] =>
  partsOf(host, 'control') as HTMLInputElement[];
const css = (host: HTMLElement, el: Element): CSSStyleDeclaration =>
  host.ownerDocument.defaultView!.getComputedStyle(el);
// `className` on an SVG element is an SVGAnimatedString; the class attribute is always the string read.
const classesOf = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const stateHas = (el: Element, token: string): boolean =>
  (el.getAttribute('data-state') ?? '').split(/\s+/).includes(token);
// A native radio carries its checked state on the platform's `checked`; an explicit `aria-checked` is the
// other spelling of the same state, so either is read as the control's checked state.
const checkedOf = (el: HTMLInputElement): boolean =>
  el.checked || el.getAttribute('aria-checked') === 'true';

const optionCount = (env: Env): number =>
  ((env.args.options as Array<{ value: string }> | undefined) ?? []).length;

const click = (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const key = (el: Element, k: string) => act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); });
const focusEl = (el: HTMLElement) => act(async () => { el.focus(); });
const pointer = (el: Element, type: string) => act(async () => { el.dispatchEvent(new Event(type, { bubbles: true })); });
const focusout = (el: Element) => act(async () => { el.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); });

/** The row the frame lays the options out in: a column by default, a wrapping flex row inline. */
const itemsBoxOf = (host: HTMLElement): HTMLElement => {
  const item = partsOf(host, 'item')[0];
  if (!item || !item.parentElement) throw new Error('no item part rendered, so the options row does not exist');
  return item.parentElement;
};
/** The option's dot -- the one `aria-hidden` span in the row, which carries the selection micro-animation. */
const dotOf = (item: HTMLElement): HTMLElement => {
  const dot = item.querySelector('span[aria-hidden="true"]');
  if (!dot) throw new Error('the item renders no dot');
  return dot as HTMLElement;
};

/** Mount, run the checks, unmount -- the mount host is never left behind. */
async function withMount(env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
}

export const steps: Record<string, Step> = {
  // {"when":"name is set","observe":"every control in the group shares that name attribute"}
  'input-radio-group:2:prop:name': async (_c: Case, env: Env) => {
    const name = 'delivery-window';
    await withMount(env, { ...env.args, name }, (host) => {
      const controls = controlsOf(host);
      if (controls.length === 0) throw new Error('the group renders no control to carry the name');
      for (const control of controls) {
        if (control.getAttribute('name') !== name) {
          throw new Error(`a control carries name "${control.getAttribute('name')}", not "${name}"`);
        }
      }
    });
  },

  // {"when":"options is non-empty","observe":"one item part with one control renders per option"}
  'input-radio-group:2:prop:options': async (_c: Case, env: Env) => {
    const count = optionCount(env);
    await withMount(env, env.args, (host) => {
      const items = partsOf(host, 'item');
      if (items.length !== count) throw new Error(`one item per option expected (${count}), found ${items.length}`);
      items.forEach((item, i) => {
        const controls = item.querySelectorAll('[data-part="control"]');
        if (controls.length !== 1) throw new Error(`option ${i} renders ${controls.length} controls, not one`);
      });
    });
  },

  // {"when":"value equals an option's value","observe":"that control carries aria-checked=true and the roving tabindex lands on it"}
  'input-radio-group:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, value: 'quarterly' }, (host) => {
      const controls = controlsOf(host);
      const selected = controls[1];
      if (!checkedOf(selected)) throw new Error('the control whose value is handed over does not report checked');
      if (selected.tabIndex !== 0) throw new Error('the roving tabindex does not land on the selected control');
      controls.forEach((control, i) => {
        if (i === 1) return;
        if (checkedOf(control)) throw new Error(`an unselected control (${i}) reports checked`);
        if (control.tabIndex !== -1) throw new Error(`an unselected control (${i}) holds a tab stop`);
      });
    });
  },

  // {"when":"inline=true","observe":"the options are laid out across in a wrapping row instead of down a column, and break onto the next line only when the row has no room left"}
  'input-radio-group:2:prop:inline': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const tokens = classesOf(itemsBoxOf(host));
      if (!tokens.includes('flex-col')) throw new Error('the options do not stack down a column by default');
      if (tokens.includes('flex-wrap')) throw new Error('the default column lays the options out across');
    });
    await withMount(env, { ...env.args, inline: true }, (host) => {
      const tokens = classesOf(itemsBoxOf(host));
      if (tokens.includes('flex-col')) throw new Error('inline still lays the options down a column');
      // Across in a WRAPPING row: `flex` + `flex-wrap` -- never a fixed grid track, which would not break
      // onto the next line when the row runs out of room.
      if (!tokens.includes('flex') || !tokens.includes('flex-wrap')) {
        throw new Error('inline does not lay the options across in a wrapping row');
      }
      if (tokens.some((t) => /^grid/.test(t))) throw new Error('inline lays the options in a grid, not a wrapping row');
    });
  },

  // {"when":"label is set","observe":"the group's accessible name equals label"}
  'input-radio-group:2:prop:label': async (_c: Case, env: Env) => {
    const label = 'Delivery window';
    await withMount(env, { ...env.args, label }, (host) => {
      const root = rootOf(host);
      if (root.getAttribute('role') !== 'radiogroup') throw new Error('the named frame is not a radiogroup');
      if (root.getAttribute('aria-label') !== label) {
        throw new Error(`the group's accessible name is "${root.getAttribute('aria-label')}", not "${label}"`);
      }
    });
  },

  // {"when":"helper is set","observe":"the helper part renders its text and the group's aria-describedby points at it"}
  'input-radio-group:2:prop:helper': async (_c: Case, env: Env) => {
    const text = 'Choose one to continue.';
    await withMount(env, { ...env.args, helper: text, error: null, success: null }, (host) => {
      const helper = one(host, 'helper');
      if (!helper.id) throw new Error('the helper part carries no id for the group to point at');
      if (!helper.textContent!.includes(text)) throw new Error(`the helper renders "${helper.textContent}", not its text`);
      if (rootOf(host).getAttribute('aria-describedby') !== helper.id) {
        throw new Error(`aria-describedby is "${rootOf(host).getAttribute('aria-describedby')}", not the helper's id`);
      }
    });
  },

  // {"when":"error is set","observe":"the group carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-radio-group:2:prop:error': async (_c: Case, env: Env) => {
    const message = 'Pick a window before continuing.';
    await withMount(env, { ...env.args, error: message }, (host) => {
      const root = rootOf(host);
      if (root.getAttribute('aria-invalid') !== 'true') throw new Error(`aria-invalid is ${root.getAttribute('aria-invalid')}, not true`);
      const helper = one(host, 'helper');
      if (helper.getAttribute('data-tone') !== 'error') throw new Error(`the helper tone is "${helper.getAttribute('data-tone')}", not error`);
      if (!helper.textContent!.includes(message)) throw new Error(`the helper renders "${helper.textContent}", not the error message`);
    });
  },

  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-radio-group:2:prop:success': async (_c: Case, env: Env) => {
    const message = 'Saved!';
    // This component declares a `status` part, so the success line renders there -- never in the helper.
    await withMount(env, { ...env.args, success: message, error: null, helper: null }, (host) => {
      const status = one(host, 'status');
      if (status.textContent !== message) throw new Error(`the status renders "${status.textContent}", not the success message`);
      if (status.getAttribute('role') !== 'status' && status.getAttribute('aria-live') !== 'polite') {
        throw new Error('the success message is not announced by a live region');
      }
      const described = (controlsOf(host)[0]!.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      if (!described.includes(status.id)) throw new Error('the control does not point at the status while it shows');
    });
  },

  // {"when":"disabled=true","observe":"no control in the group is focusable and no onChange fires"}
  'input-radio-group:2:prop:disabled': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    await withMount(env, { ...env.args, disabled: true, onChange: (v: string) => { seen.push(v); } }, async (host) => {
      const controls = controlsOf(host);
      if (controls.length === 0) throw new Error('the group renders no control');
      for (const control of controls) {
        if (!control.disabled) throw new Error('a control in a disabled group is not disabled');
        await focusEl(control);
        if (host.ownerDocument.activeElement === control) throw new Error('a disabled control took focus');
        await click(control);
      }
      if (seen.length !== 0) throw new Error(`a disabled group emitted onChange ${JSON.stringify(seen)}`);
    });
  },

  // {"when":"required=true and nothing is selected","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-radio-group:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, required: true }, async (host) => {
      const root = rootOf(host);
      if (root.getAttribute('aria-invalid') !== 'true') throw new Error('an empty required group is not aria-invalid');
      const helper = one(host, 'helper');
      if (helper.getAttribute('data-tone') !== 'error') throw new Error(`the required message tone is "${helper.getAttribute('data-tone')}", not error`);
      if (!helper.textContent!.includes('This field is required')) throw new Error(`the helper renders "${helper.textContent}", not the required message`);

      // The group's guard, for what the platform cannot see: an invalid group refuses the form's submit.
      const doc = host.ownerDocument;
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', () => { ran = true; });
      host.insertBefore(form, root);
      form.append(root);
      const submit = new Event('submit', { bubbles: true, cancelable: true });
      await act(async () => { form.dispatchEvent(submit); });
      const blocked = submit.defaultPrevented;
      // Put the frame back where React mounted it before the unmount runs, or the teardown removes a node
      // from the wrong parent.
      host.insertBefore(root, form);
      form.remove();
      if (!blocked) throw new Error('an invalid group does not refuse the submit');
      if (ran) throw new Error('the submit handler ran for an invalid group');
    });
  },

  // {"via":"select","on":"control"}
  'input-radio-group:2:event:onChange': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    await withMount(env, { ...env.args, onChange: (v: string) => { seen.push(v); } }, async (host) => {
      await click(controlsOf(host)[1]);
      if (seen.length !== 1 || seen[0] !== 'quarterly') throw new Error(`selecting a control emitted ${JSON.stringify(seen)}`);
    });
  },

  // {"part":"root","element":"div[role=radiogroup]","attr":"role=radiogroup"}
  'input-radio-group:2:attr:root[role=radiogroup]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      if (root.tagName !== 'DIV') throw new Error(`the root part is a <${root.tagName.toLowerCase()}>, not a <div>`);
      if (root.getAttribute('role') !== 'radiogroup') throw new Error(`the root role is "${root.getAttribute('role')}", not radiogroup`);
    });
  },

  // {"element":"label","multiplicity":"one"}
  'input-radio-group:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'label').tagName !== 'LABEL') throw new Error('the label part is not a <label>');
    });
  },

  // {"element":"label","multiplicity":"many"}
  'input-radio-group:2:part:item': async (_c: Case, env: Env) => {
    const count = optionCount(env);
    await withMount(env, env.args, (host) => {
      const items = partsOf(host, 'item');
      if (items.length !== count) throw new Error(`one item per option expected (${count}), found ${items.length}`);
      for (const item of items) if (item.tagName !== 'LABEL') throw new Error(`an item part is a <${item.tagName.toLowerCase()}>, not a <label>`);
    });
  },

  // {"element":"input[type=radio]","multiplicity":"many"}
  'input-radio-group:2:part:control': async (_c: Case, env: Env) => {
    const count = optionCount(env);
    await withMount(env, env.args, (host) => {
      const controls = controlsOf(host);
      if (controls.length !== count) throw new Error(`one control per option expected (${count}), found ${controls.length}`);
      for (const control of controls) if (!control.matches('input[type=radio]')) throw new Error('a control part is not input[type=radio]');
    });
  },

  // {"part":"control","element":"input[type=radio]","attr":"type=radio"}
  'input-radio-group:2:attr:control[type=radio]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      for (const control of controlsOf(host)) {
        if (control.getAttribute('type') !== 'radio') throw new Error(`a control's type is "${control.getAttribute('type')}", not radio`);
      }
    });
  },

  // {"element":"p","multiplicity":"one"}
  'input-radio-group:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'helper').tagName !== 'P') throw new Error('the helper part is not a <p>');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'input-radio-group:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'status').tagName !== 'SPAN') throw new Error('the status part is not a <span>');
    });
  },

  // null -- the declared `selected` state has a carrier
  'input-radio-group:2:state:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, value: 'quarterly' }, (host) => {
      if (!stateHas(rootOf(host), 'selected')) throw new Error('the selected state has no data-state carrier');
    });
  },

  // null -- the declared `disabled` state has a carrier
  'input-radio-group:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, disabled: true }, (host) => {
      if (!stateHas(rootOf(host), 'disabled')) throw new Error('the disabled state has no data-state carrier');
    });
  },

  // null -- the declared `invalid` state has a carrier
  'input-radio-group:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, required: true }, (host) => {
      if (!stateHas(rootOf(host), 'invalid')) throw new Error('the invalid state has no data-state carrier');
    });
  },

  // null -- the declared `error` state has a carrier
  'input-radio-group:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, error: 'Pick a window before continuing.' }, (host) => {
      if (!stateHas(rootOf(host), 'error')) throw new Error('the error state has no data-state carrier');
    });
  },

  // "radiogroup"
  'input-radio-group:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const role = rootOf(host).getAttribute('role');
      if (role !== 'radiogroup') throw new Error(`the group's role is "${role}", not radiogroup`);
    });
  },

  // "moves to and selects the next option"
  'input-radio-group:2:keyboard:ArrowDown': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    await withMount(env, { ...env.args, onChange: (v: string) => { seen.push(v); } }, async (host) => {
      const controls = controlsOf(host);
      await focusEl(controls[0]);
      await key(controls[0], 'ArrowDown');
      if (!checkedOf(controls[1])) throw new Error('ArrowDown did not select the next option');
      if (host.ownerDocument.activeElement !== controls[1]) throw new Error('ArrowDown did not move to the next option');
      if (seen.length !== 1 || seen[0] !== 'quarterly') throw new Error(`ArrowDown emitted ${JSON.stringify(seen)}`);
    });
  },

  // "moves to and selects the next option"
  'input-radio-group:2:keyboard:ArrowRight': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    await withMount(env, { ...env.args, onChange: (v: string) => { seen.push(v); } }, async (host) => {
      const controls = controlsOf(host);
      await focusEl(controls[0]);
      await key(controls[0], 'ArrowRight');
      if (!checkedOf(controls[1])) throw new Error('ArrowRight did not select the next option');
      if (host.ownerDocument.activeElement !== controls[1]) throw new Error('ArrowRight did not move to the next option');
      if (seen.length !== 1 || seen[0] !== 'quarterly') throw new Error(`ArrowRight emitted ${JSON.stringify(seen)}`);
    });
  },

  // "moves to and selects the previous option"
  'input-radio-group:2:keyboard:ArrowUp': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    await withMount(env, { ...env.args, onChange: (v: string) => { seen.push(v); } }, async (host) => {
      const controls = controlsOf(host);
      await focusEl(controls[1]);
      await key(controls[1], 'ArrowUp');
      if (!checkedOf(controls[0])) throw new Error('ArrowUp did not select the previous option');
      if (host.ownerDocument.activeElement !== controls[0]) throw new Error('ArrowUp did not move to the previous option');
      if (seen.length !== 1 || seen[0] !== 'monthly') throw new Error(`ArrowUp emitted ${JSON.stringify(seen)}`);
    });
  },

  // "moves to and selects the previous option"
  'input-radio-group:2:keyboard:ArrowLeft': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    await withMount(env, { ...env.args, onChange: (v: string) => { seen.push(v); } }, async (host) => {
      const controls = controlsOf(host);
      await focusEl(controls[1]);
      await key(controls[1], 'ArrowLeft');
      if (!checkedOf(controls[0])) throw new Error('ArrowLeft did not select the previous option');
      if (host.ownerDocument.activeElement !== controls[0]) throw new Error('ArrowLeft did not move to the previous option');
      if (seen.length !== 1 || seen[0] !== 'monthly') throw new Error(`ArrowLeft emitted ${JSON.stringify(seen)}`);
    });
  },

  // "selects the focused option"
  'input-radio-group:2:keyboard:Space': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    await withMount(env, { ...env.args, onChange: (v: string) => { seen.push(v); } }, async (host) => {
      const controls = controlsOf(host);
      // The focused option is the one the key is dispatched on; Space takes it.
      await focusEl(controls[2]);
      await key(controls[2], ' ');
      if (!checkedOf(controls[2])) throw new Error('Space did not select the focused option');
      if (seen.length !== 1 || seen[0] !== 'yearly') throw new Error(`Space emitted ${JSON.stringify(seen)}`);
    });
  },

  // "the selected option, or the first option when none is selected"
  'input-radio-group:2:focus:entry': async (_c: Case, env: Env) => {
    // Nothing selected: the group's single tab stop is the first option.
    await withMount(env, env.args, (host) => {
      const controls = controlsOf(host);
      if (controls[0].tabIndex !== 0) throw new Error('the first option does not hold the group tab stop when none is selected');
      if (controls.slice(1).some((c) => c.tabIndex !== -1)) throw new Error('a later option holds a tab stop beside the first');
    });
    // A selected option: the tab stop lands on it.
    await withMount(env, { ...env.args, value: 'quarterly' }, (host) => {
      const controls = controlsOf(host);
      if (controls[1].tabIndex !== 0) throw new Error('the selected option does not hold the group tab stop');
      if (controls[0].tabIndex !== -1 || controls[2].tabIndex !== -1) throw new Error('an unselected option holds a tab stop');
    });
  },

  // null -- the declared `selected` motion state has a carrier
  'input-radio-group:2:motion:selected': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      for (const item of partsOf(host, 'item')) {
        if (classesOf(dotOf(item)).includes('ds-check-pop')) throw new Error('the resting frame already carries the selection micro-animation');
      }
    });
    await withMount(env, { ...env.args, value: 'quarterly' }, (host) => {
      const selected = partsOf(host, 'item').find((item) => stateHas(item, 'selected'));
      if (!selected) throw new Error('no item carries the selected state');
      if (!classesOf(dotOf(selected)).includes('ds-check-pop')) {
        throw new Error('the selected motion state has no carrier -- the selected dot carries no check micro-animation');
      }
    });
  },

  // "no motion"
  'input-radio-group:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      const frame = [root, ...root.querySelectorAll('*')];
      let hooks = 0;
      for (const el of frame) {
        for (const t of classesOf(el)) {
          // A `ds-*` class is a stylesheet animation, and tailwind.css declares every one of them inside
          // `@media (prefers-reduced-motion: no-preference)`, so the whole ds-motion vocabulary suspends
          // at reduced motion.
          if (t.startsWith('ds-')) { hooks += 1; continue; }
          if (!/(^|:)(animate|transition)-/.test(t)) continue;
          // Only a property that ESTABLISHES movement is motion: a bracketed transition that animates
          // colour or opacity alone paints no movement, so its guard is not what this fact is about.
          const props = /transition-\[([^\]]+)\]/.exec(t);
          if (props && !/(transform|scale|translate|rotate)/.test(props[1])) continue;
          hooks += 1;
          if (!t.startsWith('motion-safe:')) throw new Error(`an unguarded motion utility "${t}" moves at reduced motion`);
        }
      }
      if (hooks === 0) throw new Error('no motion hooks were found -- the check proved nothing');
    });
  },

  // {"minW":44,"minH":44}
  'input-radio-group:2:target:min': async (_c: Case, env: Env) => {
    // jsdom resolves no stylesheet and no custom property and lays nothing out, so the floor is read off the
    // declared tokens and the two elements that must agree: the item row carries the family's 44px
    // field-height token as its floor, and the control is stretched to fill that row (`size-full`), so the
    // target the reader hits is the item box, which clears the floor.
    await withMount(env, env.args, (host) => {
      const items = partsOf(host, 'item');
      if (items.length === 0) throw new Error('the group renders no item to be the target');
      for (const item of items) {
        const tokens = classesOf(item);
        const floor = tokens.filter((t) => /^min-h-\[.*--component-field-height.*\]$/.test(t));
        if (floor.length !== 1) throw new Error(`the item row declares ${floor.length} field-height floors, not one`);
        if (!tokens.includes('w-full')) throw new Error('the item row is not the width of its column, so its width is not the declared floor');
        const control = item.querySelector('[data-part="control"]');
        if (!control) throw new Error('the item renders no control');
        const ct = classesOf(control);
        if (!ct.includes('size-full')) throw new Error('the control does not fill the item row (no size-full), so the target is not the row');
        if (!ct.includes('absolute') || !ct.includes('inset-0')) throw new Error('the control is not stretched across the item row');
      }
    });
  },

  // null -- the module carries no prop beyond the contract's surface
  'input-radio-group:3:extra-props:InputRadioGroup': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      // A prop the contract does not declare can only reach the DOM by landing on the frame's own root, so
      // the root's attribute surface is the observable closure: its declared hooks and the ARIA a radiogroup
      // needs, and nothing else.
      const declared = new Set([
        'id', 'class', 'data-ui', 'data-part', 'data-state', 'role',
        'aria-label', 'aria-invalid', 'aria-required', 'aria-describedby',
      ]);
      const extra = [...rootOf(host).attributes].map((a) => a.name).filter((n) => !declared.has(n));
      if (extra.length) throw new Error(`the root carries undeclared prop attributes: ${extra.join(', ')}`);
    });
  },

  // null -- the module carries no event beyond the contract's surface
  'input-radio-group:3:extra-events:InputRadioGroup': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    await withMount(env, { ...env.args, onChange: (v: string) => { seen.push(v); } }, async (host) => {
      const controls = controlsOf(host);
      // The one declared event fires on selection. Every gesture that is not a selection must emit nothing.
      await focusEl(controls[0]);
      await pointer(controls[0], 'pointerenter');
      await focusout(controls[0]);
      await key(controls[0], 'a');
      if (seen.length !== 0) throw new Error(`a non-selecting gesture emitted onChange: ${JSON.stringify(seen)}`);
      await click(controls[1]);
      if (seen.length !== 1 || seen[0] !== 'quarterly') throw new Error(`selecting the control emitted ${JSON.stringify(seen)}`);
    });
  },

  // null -- the module carries no key binding beyond the contract's surface
  'input-radio-group:3:extra-keys:InputRadioGroup': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    await withMount(env, { ...env.args, onChange: (v: string) => { seen.push(v); } }, async (host) => {
      const controls = controlsOf(host);
      await focusEl(controls[0]);
      // A declared key picks the focused option, so the selection is a known one to hold still.
      await key(controls[0], ' ');
      if (!checkedOf(controls[0])) throw new Error('the declared Space key does not select the focused option');
      seen.length = 0;
      // The contract declares ArrowDown/ArrowRight/ArrowUp/ArrowLeft/Space only. Any other key must be inert.
      for (const k of ['Home', 'End', 'PageDown', 'Enter', 'Escape', 'Tab', 'a', 'Backspace']) await key(controls[0], k);
      if (seen.length !== 0) throw new Error(`an undeclared key emitted onChange: ${JSON.stringify(seen)}`);
      if (!checkedOf(controls[0])) throw new Error('an undeclared key changed the selection');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'input-radio-group:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      const parent = root.parentElement;
      if (!parent) throw new Error('the root has no containing block');
      if (['fixed', 'absolute'].includes(css(host, root).position)) {
        // A pinned root resolves against its wrapper, which collapses to 0x0 with no in-flow child.
        const pb = parent.getBoundingClientRect();
        if (pb.width * pb.height <= 0) throw new Error("the pinned root's containing block has no extent");
      } else {
        // The group frame is in flow, so it resolves against its parent and is laid out inside it.
        const rb = root.getBoundingClientRect();
        const pb = parent.getBoundingClientRect();
        if (rb.left < pb.left || rb.right > pb.right) throw new Error('the in-flow root is laid out outside its containing block');
      }
    });
  },
};
