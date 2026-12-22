// Steps for label: one per prose fact. Each step asserts the fact its own case states, against the SHIPPED
// frame (label/Label.tsx). jsdom lays nothing out and loads no stylesheet, so a declared paint (the text case)
// is read off the carrier the frame declares for it -- the class on the row the DOM text and the accessible
// name are checked against -- and the containing-block pair is read off the frame's own flow.
import type { Step, Mounted, Env } from '../runtime';
import { defaultMessage } from '../../messages';

/** Fail with the case's own words, never a bare throw. */
const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };

/** A part by name, or a throw naming the part that is not in the frame. */
const need = (host: ParentNode, part: string): HTMLElement => {
  const el = host.querySelector(`[data-part="${part}"]`);
  check(el, `the ${part} part is not in the frame`);
  return el as HTMLElement;
};
const rootOf = (host: ParentNode): HTMLElement => need(host, 'root');

/** Mount one set of args, run the body, always unmount. */
const withFrame = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"required=true","observe":"the indicator renders the required marker while the associated control's own required prop stays the source of truth"}
  'label:2:prop:required': async (_c, env) => {
    const word = defaultMessage('label', 'required');
    await withFrame(env, { ...env.args, required: true }, (m) => {
      const indicator = need(m.host, 'indicator');
      check(indicator.hidden === false, 'the required indicator is hidden while required is true');
      check(indicator.textContent === word, `the indicator renders "${indicator.textContent}", not the catalogue word "${word}"`);
      // The label only MARKS the row: it contributes nothing to the control's required state, whose own prop
      // stays the source of truth -- the label element carries no `required`/`aria-required` of its own.
      const root = rootOf(m.host);
      check(!root.hasAttribute('required'), 'the label carries a `required` attribute -- the control own prop is the source of truth');
      check(!root.hasAttribute('aria-required'), 'the label carries `aria-required` -- the control own prop is the source of truth');
    });
  },

  // {"when":"bare=true","observe":"the frame yields the DOM to the caller: no inner label span and no indicator part render, and the caller's own className is the whole look"}
  'label:2:prop:bare': async (_c, env) => {
    const className = 'inline-flex items-center gap-1';
    await withFrame(env, { ...env.args, bare: true, className }, (m) => {
      const root = rootOf(m.host);
      check(root.tagName.toLowerCase() === 'label', 'the bare frame is not the label element');
      check(m.host.querySelector('[data-part="label"]') === null, 'the bare frame renders an inner label span');
      check(m.host.querySelector('[data-part="indicator"]') === null, 'the bare frame renders an indicator part');
      check(root.textContent === 'E-mail', `the bare frame renders "${root.textContent}", not the caller children`);
      check(root.className === className, `the root class is "${root.className}", not the caller className alone`);
    });
  },

  // {"when":"textCase=uppercase","observe":"the row's computed text-transform is uppercase while the label's own text node and the accessible name it contributes to its control stay exactly as the caller wrote them"}
  'label:2:prop:textCase': async (_c, env) => {
    await withFrame(env, { ...env.args, textCase: 'uppercase' }, (m) => {
      const root = rootOf(m.host);
      const text = need(m.host, 'label');
      // The paint carrier: `uppercase` sits on the ROOT so text-transform inherits to the word and the marker,
      // and the row declares the case it paints. jsdom carries no stylesheet, so the carrier is the reading.
      check(root.classList.contains('uppercase'), 'the row does not carry the uppercase paint class');
      check(root.getAttribute('data-case') === 'uppercase', `data-case is "${root.getAttribute('data-case')}", not "uppercase"`);
      // The paint is not the content: the text node, and the name the control is given, keep the caller casing.
      check(text.textContent === 'E-mail', `the text node is "${text.textContent}", not the caller casing`);
      check((root.textContent ?? '').includes('E-mail'), 'the accessible name does not keep the caller casing');
    });
  },

  // {"when":"marker=symbol","observe":"the indicator renders the bare asterisk instead of the catalogue word, in the same slot outside the truncating span, and neither spelling reaches the control's accessible name because the marker is aria-hidden"}
  'label:2:prop:marker': async (_c, env) => {
    const word = defaultMessage('label', 'required');
    await withFrame(env, { ...env.args, required: true, marker: 'symbol' }, (m) => {
      const indicator = need(m.host, 'indicator');
      const text = need(m.host, 'label');
      check(indicator.getAttribute('data-marker') === 'symbol', `data-marker is "${indicator.getAttribute('data-marker')}", not "symbol"`);
      check(indicator.textContent === '*', `the marker renders "${indicator.textContent}", not the bare asterisk`);
      // Same slot as the word: outside the truncating span, so the mark is never the thing that gets cut.
      check(indicator.parentElement === rootOf(m.host), 'the indicator is not a child of the label root');
      check(!text.contains(indicator), 'the indicator sits inside the truncating span');
      check(indicator.getAttribute('aria-hidden') === 'true', 'the symbol marker is read out (aria-hidden is not "true")');
    });
    // The word spelling keeps the same slot, draws the catalogue word, and is equally aria-hidden.
    await withFrame(env, { ...env.args, required: true, marker: 'word' }, (m) => {
      const indicator = need(m.host, 'indicator');
      check(indicator.textContent === word, `the word marker renders "${indicator.textContent}", not "${word}"`);
      check(!need(m.host, 'label').contains(indicator), 'the word marker sits inside the truncating span');
      check(indicator.getAttribute('aria-hidden') === 'true', 'the word marker is read out (aria-hidden is not "true")');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'label:2:part:label': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const spans = m.host.querySelectorAll('[data-part="label"]');
      check(spans.length === 1, `the frame carries ${spans.length} label parts, not one`);
      check(spans[0].tagName.toLowerCase() === 'span', 'the label part is not a span');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'label:2:part:indicator': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const spans = m.host.querySelectorAll('[data-part="indicator"]');
      check(spans.length === 1, `the frame carries ${spans.length} indicator parts, not one`);
      check(spans[0].tagName.toLowerCase() === 'span', 'the indicator part is not a span');
    });
  },

  // "native label element"
  'label:2:a11y:role': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      check(rootOf(m.host).tagName.toLowerCase() === 'label', 'the root is not a native label element');
    });
  },

  // "no motion"
  'label:2:motion:reducedMotion': async (_c, env) => {
    // Motion the frame keeps under reduced motion must be GUARDED (`motion-safe:`) or the pack's own ambient
    // `ds-*` layer; an unprefixed Tailwind motion utility on a node this component authors is motion that runs
    // whatever the preference says.
    const MOTION = /^(animate-|transition$|transition-|scale-|translate-|rotate-)/;
    await withFrame(env, env.args, (m) => {
      const own = [rootOf(m.host), need(m.host, 'label'), need(m.host, 'indicator')];
      const bare = own.flatMap((el) => [...el.classList]).filter((t) => !t.includes(':') && MOTION.test(t));
      check(bare.length === 0, `unguarded motion utility under reduced motion: ${bare.join(', ')}`);
    });
  },

  // {"minW":0,"minH":0}
  'label:2:target:min': async (_c, env) => {
    // The declared floor is 0x0 -- the row IS its own box, with no forced hit area. Any min-w/min-h utility on
    // a part may only restate that zero floor.
    const POSITIVE_MIN = /^min-[wh]-(?!0$).+/;
    await withFrame(env, env.args, (m) => {
      const own = [rootOf(m.host), need(m.host, 'label'), need(m.host, 'indicator')];
      const forced = own.flatMap((el) => [...el.classList]).filter((t) => POSITIVE_MIN.test(t));
      check(forced.length === 0, `the frame forces a hit area above the declared 0x0 floor: ${forced.join(', ')}`);
    });
  },

  // null
  'label:3:extra-props:Label': async (_c, env) => {
    // The contract's props are required/bare/textCase/marker. None may reach the DOM as an attribute, and no
    // `data-*` hook beyond the three the frame declares may appear.
    const HOOKS = ['data-ui', 'data-part', 'data-case'];
    const PROPS = ['required', 'bare', 'textcase', 'text-case', 'marker'];
    await withFrame(env, env.args, (m) => {
      const names = [...rootOf(m.host).attributes].map((a) => a.name);
      const extraHooks = names.filter((n) => n.startsWith('data-') && !HOOKS.includes(n));
      const leaked = names.filter((n) => PROPS.includes(n.toLowerCase()));
      check(extraHooks.length === 0 && leaked.length === 0, `undeclared prop surface on the root: ${[...extraHooks, ...leaked].join(', ')}`);
    });
  },

  // null
  'label:3:extra-events:Label': async (_c, env) => {
    // The entry declares no events: a click on the root changes nothing -- a hidden handler the contract does
    // not declare would move the frame here.
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      const before = root.outerHTML;
      root.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      check(root.outerHTML === before, 'a click changed the frame although the entry declares no events');
    });
  },

  // null
  'label:3:extra-keys:Label': async (_c, env) => {
    // No key is declared: the label takes no keyboard surface -- it is not focusable and carries no key role.
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      check(!root.hasAttribute('tabindex'), `the root carries tabindex="${root.getAttribute('tabindex')}" although the entry declares no keys`);
      check(root.tabIndex === -1, `the root is focusable (tabIndex ${root.tabIndex}) although the entry declares no keys`);
      check(!['button', 'link', 'textbox', 'tab', 'switch'].includes(root.getAttribute('role') ?? ''), `the root carries the interactive role "${root.getAttribute('role')}" although the entry declares no keys`);
    });
  },

  // {"kind":"containing-block","a":"root"}
  'label:geometry:containing-block': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      const position = getComputedStyle(root).position || 'static';
      // An in-flow root needs no containing block; only a pinned one resolves against a parent that must have extent.
      if (position !== 'fixed' && position !== 'absolute') return;
      const box = root.parentElement?.getBoundingClientRect();
      check(((box?.width ?? 0) * (box?.height ?? 0)) > 0, 'the pinned root resolves against a containing block with no extent');
    });
  },
};
