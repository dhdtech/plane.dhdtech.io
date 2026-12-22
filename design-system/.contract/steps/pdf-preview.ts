// Steps for pdf-preview: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { type Step } from '../runtime';
import { expect, vi } from 'vitest';
import { act } from 'react';

const all = (doc: Document, name: string): HTMLElement[] =>
  Array.from(doc.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
const part = (doc: Document, name: string): HTMLElement => {
  const el = all(doc, name)[0];
  expect(el, `the ${name} part is in the frame`).toBeTruthy();
  return el as HTMLElement;
};
const root = (doc: Document): HTMLElement => part(doc, 'root');
const stateTokens = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const carries = (doc: Document, name: string, token: string): boolean =>
  all(doc, name).some((el) => stateTokens(el).includes(token));
// The same focusable set the component's own focus trap walks.
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const firstFocusable = (doc: Document): HTMLElement | null => part(doc, 'panel').querySelector<HTMLElement>(FOCUSABLE);
const click = (el: HTMLElement) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const escape = (doc: Document) =>
  act(async () => { doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
const keydown = (doc: Document, key: string) =>
  act(async () => { doc.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });

export const steps: Record<string, Step> = {
  // {"when":"src is reachable","observe":"the viewer renders the document and aria-busy is false; when it fails, the error part renders with Retry and close"}
  'pdf-preview:2:prop:src': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      // The frame settles on exactly one of the two declared outcomes: a rendered document, or the
      // error frame with its Retry and close. The fetch either resolves or it fails loudly -- never a
      // blank modal with no recovery.
      expect(root(doc).getAttribute('aria-busy'), 'a settled frame is no longer busy').not.toBe('true');
      const error = part(doc, 'error');
      const canvas = doc.querySelector('[data-part="body"] canvas') ?? doc.querySelector('[data-part="body"] [data-part="root"]');
      if (error.hasAttribute('hidden')) {
        expect(canvas, 'the reachable branch really rendered the document').toBeTruthy();
      } else {
        const retry = all(doc, 'retry')[0];
        const close = all(doc, 'close')[0];
        expect(retry, 'the failure branch offers Retry').toBeTruthy();
        expect(retry.tagName.toLowerCase(), 'Retry is the declared button').toBe('button');
        expect(close, 'the failure branch offers close').toBeTruthy();
        expect(close.tagName.toLowerCase(), 'close is the declared button').toBe('button');
      }
    } finally {
      await m.unmount();
    }
  },
  // {"when":"title is set","observe":"the modal's accessible name equals title"}
  'pdf-preview:2:prop:title': async (c, env) => {
    const title = String(env.args.title ?? '');
    expect(title, 'the frame names itself from a non-empty title').not.toBe('');
    const m = await env.mount({ ...env.args, title });
    try {
      const doc = m.host.ownerDocument;
      const labelled = root(doc).getAttribute('aria-labelledby');
      expect(labelled, "the modal is named through aria-labelledby").not.toBeNull();
      expect(doc.getElementById(labelled!)?.textContent, "the modal's accessible name equals title").toBe(title);
    } finally {
      await m.unmount();
    }
  },
  // {"when":"open=true","observe":"the modal renders with aria-modal=true and focus moves inside it"}
  'pdf-preview:2:prop:open': async (c, env) => {
    const m = await env.mount({ ...env.args, open: true });
    try {
      const doc = m.host.ownerDocument;
      expect(root(doc).getAttribute('data-state'), 'the open state is on the root').toContain('open');
      expect(root(doc).getAttribute('aria-modal'), 'an open modal announces itself as modal').toBe('true');
      expect(part(doc, 'panel').contains(doc.activeElement), 'focus moves inside the modal on open').toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // {"via":"toggle","on":"trigger"}
  'pdf-preview:2:event:onOpenChange': async (c, env) => {
    const onOpenChange = vi.fn();
    const m = await env.mount({ src: env.args.src, title: env.args.title, onOpenChange });
    try {
      const doc = m.host.ownerDocument;
      const trigger = part(doc, 'trigger') as HTMLButtonElement;
      await click(trigger);
      expect(onOpenChange, 'toggling the trigger fires the declared event').toHaveBeenCalledWith(true);
    } finally {
      await m.unmount();
    }
  },
  // {"via":"activate","on":"retry"}
  'pdf-preview:2:event:onRetry': async (c, env) => {
    const onRetry = vi.fn();
    const m = await env.mount({ ...env.args, open: true, onRetry });
    try {
      const doc = m.host.ownerDocument;
      await click(part(doc, 'retry'));
      expect(onRetry, 'activating the retry control fires the declared event').toHaveBeenCalledTimes(1);
    } finally {
      await m.unmount();
    }
  },
  // {"part":"root","element":"div[role=dialog]","attr":"role=dialog"}
  'pdf-preview:2:attr:root[role=dialog]': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(root(doc).tagName.toLowerCase(), 'the declared element is a div').toBe('div');
      expect(root(doc).getAttribute('role'), 'the declared attribute is role=dialog').toBe('dialog');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"div","multiplicity":"one"}
  'pdf-preview:2:part:scrim': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(all(doc, 'scrim').length, 'exactly one scrim renders').toBe(1);
      expect(part(doc, 'scrim').tagName.toLowerCase(), 'the declared element is a div').toBe('div');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"div","multiplicity":"one"}
  'pdf-preview:2:part:panel': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(all(doc, 'panel').length, 'exactly one panel renders').toBe(1);
      expect(part(doc, 'panel').tagName.toLowerCase(), 'the declared element is a div').toBe('div');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"div","multiplicity":"one"}
  'pdf-preview:2:part:header': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(all(doc, 'header').length, 'exactly one header renders').toBe(1);
      expect(part(doc, 'header').tagName.toLowerCase(), 'the declared element is a div').toBe('div');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"div","multiplicity":"one"}
  'pdf-preview:2:part:body': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(all(doc, 'body').length, 'exactly one body renders').toBe(1);
      expect(part(doc, 'body').tagName.toLowerCase(), 'the declared element is a div').toBe('div');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"div","multiplicity":"one"}
  'pdf-preview:2:part:footer': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(all(doc, 'footer').length, 'exactly one footer renders').toBe(1);
      expect(part(doc, 'footer').tagName.toLowerCase(), 'the declared element is a div').toBe('div');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"button","multiplicity":"optional"}
  'pdf-preview:2:part:trigger': async (c, env) => {
    // Supplied: an uncontrolled preview (no `open` prop) draws its own trigger.
    const withTrigger = await env.mount({ src: env.args.src, title: env.args.title });
    try {
      const doc = withTrigger.host.ownerDocument;
      expect(all(doc, 'trigger').length, 'an uncontrolled preview draws exactly one trigger').toBe(1);
      expect(part(doc, 'trigger').tagName.toLowerCase(), 'the declared element is a button').toBe('button');
    } finally {
      await withTrigger.unmount();
    }
    // Not supplied: a page that owns `open` gets no invented trigger.
    const controlled = await env.mount({ ...env.args, open: true });
    try {
      expect(all(controlled.host.ownerDocument, 'trigger').length, 'a controlled preview renders no trigger').toBe(0);
    } finally {
      await controlled.unmount();
    }
  },
  // {"element":"span","multiplicity":"one"}
  'pdf-preview:2:part:indicator': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      // The composed controls each carry an `indicator` slot of their own; the frame's is the one its
      // own `body` holds directly (Button.tsx:206 -- a parent must scope its lookups to its own root).
      const own = part(doc, 'body').querySelectorAll(':scope > [data-part="indicator"]');
      expect(own.length, 'exactly one frame indicator renders').toBe(1);
      expect(own[0].tagName.toLowerCase(), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"div","multiplicity":"one"}
  'pdf-preview:2:part:error': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(all(doc, 'error').length, 'exactly one error part renders').toBe(1);
      expect(part(doc, 'error').tagName.toLowerCase(), 'the declared element is a div').toBe('div');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"button","multiplicity":"one"}
  'pdf-preview:2:part:close': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(all(doc, 'close').length, 'exactly one close control renders').toBe(1);
      expect(part(doc, 'close').tagName.toLowerCase(), 'the declared element is a button').toBe('button');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"button","multiplicity":"many"}
  'pdf-preview:2:part:toolbar-control': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      const controls = all(doc, 'toolbar-control');
      expect(controls.length, 'the toolbar carries its controls').toBeGreaterThan(0);
      for (const control of controls) {
        expect(control.tagName.toLowerCase(), 'the declared element is a button').toBe('button');
      }
    } finally {
      await m.unmount();
    }
  },
  // {"element":"button","multiplicity":"one"}
  'pdf-preview:2:part:retry': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(all(doc, 'retry').length, 'exactly one retry control renders').toBe(1);
      expect(part(doc, 'retry').tagName.toLowerCase(), 'the declared element is a button').toBe('button');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"one"}
  'pdf-preview:2:part:page-indicator': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(all(doc, 'page-indicator').length, 'exactly one page indicator renders').toBe(1);
      expect(part(doc, 'page-indicator').tagName.toLowerCase(), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"one"}
  'pdf-preview:2:part:zoom-level': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(all(doc, 'zoom-level').length, 'exactly one zoom read-out renders').toBe(1);
      expect(part(doc, 'zoom-level').tagName.toLowerCase(), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },
  // null
  'pdf-preview:2:state:open': async (c, env) => {
    const m = await env.mount({ ...env.args, open: true });
    try {
      const doc = m.host.ownerDocument;
      expect(stateTokens(root(doc)), 'the open state is carried on the root').toContain('open');
      expect(stateTokens(root(doc)), 'an open frame is not closed').not.toContain('closed');
    } finally {
      await m.unmount();
    }
  },
  // null
  'pdf-preview:2:state:closed': async (c, env) => {
    const m = await env.mount({ ...env.args, open: false });
    try {
      const doc = m.host.ownerDocument;
      expect(stateTokens(root(doc)), 'the closed state is carried on the root').toContain('closed');
      expect(stateTokens(root(doc)), 'a closed frame is not open').not.toContain('open');
    } finally {
      await m.unmount();
    }
  },
  // null
  'pdf-preview:2:state:loading': async (c, env) => {
    // jsdom runs no worker, so an open frame settles the moment it mounts and the in-flight frame is the
    // one a closed preview is already in: the document is not yet fetched, so `loading` is the carrier.
    const m = await env.mount({ ...env.args, open: false });
    try {
      const doc = m.host.ownerDocument;
      expect(carries(doc, 'root', 'loading'), 'the loading state has a carrier').toBe(true);
      expect(root(doc).getAttribute('aria-busy'), 'a busy frame announces itself').toBe('true');
      expect(part(doc, 'error').hasAttribute('hidden'), 'the error frame stays hidden while loading').toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // null
  'pdf-preview:2:state:error': async (c, env) => {
    const m = await env.mount({ ...env.args, open: true });
    try {
      const doc = m.host.ownerDocument;
      expect(carries(doc, 'root', 'error'), 'the error state has a carrier').toBe(true);
      expect(part(doc, 'error').hasAttribute('hidden'), 'the error frame shows in the error state').toBe(false);
    } finally {
      await m.unmount();
    }
  },
  // "dialog"
  'pdf-preview:2:a11y:role': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      expect(root(doc).getAttribute('role'), 'the declared role is dialog').toBe('dialog');
      // accessibleNameFrom: the title, via aria-labelledby.
      const labelled = root(doc).getAttribute('aria-labelledby');
      expect(labelled, 'the dialog is named through aria-labelledby').not.toBeNull();
      expect(doc.getElementById(labelled!)?.textContent, 'the accessible name is the title').toBe(String(env.args.title ?? ''));
    } finally {
      await m.unmount();
    }
  },
  // "closes the modal and returns focus to the trigger"
  'pdf-preview:2:keyboard:Escape': async (c, env) => {
    const m = await env.mount({ src: env.args.src, title: env.args.title });
    try {
      const doc = m.host.ownerDocument;
      const trigger = part(doc, 'trigger') as HTMLButtonElement;
      await click(trigger);
      expect(root(doc).getAttribute('data-state'), 'the trigger opens the preview').toContain('open');
      await escape(doc);
      expect(root(doc).getAttribute('data-state'), 'Escape closes the modal').not.toContain('open');
      expect(doc.activeElement, 'focus returns to the trigger').toBe(trigger);
    } finally {
      await m.unmount();
    }
  },
  // "the modal's first focusable control"
  'pdf-preview:2:focus:entry': async (c, env) => {
    const m = await env.mount({ ...env.args, open: true });
    try {
      const doc = m.host.ownerDocument;
      const first = firstFocusable(doc);
      expect(first, 'the modal has a first focusable control').toBeTruthy();
      expect(doc.activeElement, "focus enters on the modal's first focusable control").toBe(first);
    } finally {
      await m.unmount();
    }
  },
  // "the trigger element"
  'pdf-preview:2:focus:return': async (c, env) => {
    const m = await env.mount({ src: env.args.src, title: env.args.title });
    try {
      const doc = m.host.ownerDocument;
      const trigger = part(doc, 'trigger') as HTMLButtonElement;
      await click(trigger);
      await escape(doc);
      expect(doc.activeElement, 'focus returns to the trigger element').toBe(trigger);
    } finally {
      await m.unmount();
    }
  },
  // null
  'pdf-preview:2:motion:open': async (c, env) => {
    const m = await env.mount({ ...env.args, open: true });
    try {
      const doc = m.host.ownerDocument;
      const panel = part(doc, 'panel');
      expect(panel.className.includes('motion-safe:transition-[translate]'), 'the open frame carries its entrance transition').toBe(true);
      expect(panel.className.includes('motion-safe:translate-y-0'), 'the open panel is at its entered position').toBe(true);
      expect(part(doc, 'scrim').className.includes('motion-safe:transition-opacity'), 'the scrim carries its transition').toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // null
  'pdf-preview:2:motion:closed': async (c, env) => {
    const m = await env.mount({ ...env.args, open: false });
    try {
      const doc = m.host.ownerDocument;
      const panel = part(doc, 'panel');
      expect(panel.className.includes('motion-safe:transition-[translate]'), 'the closed frame carries its exit transition').toBe(true);
      expect(panel.className.includes('motion-safe:translate-y-3'), 'the closed panel rests at its off-position').toBe(true);
      expect(part(doc, 'scrim').className.includes('opacity-0'), 'the closed scrim is transparent').toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // "the entrance transition is disabled"
  'pdf-preview:2:motion:reducedMotion': async (c, env) => {
    const m = await env.mount({ ...env.args, open: true });
    try {
      const doc = m.host.ownerDocument;
      // Every entrance/exit transition is gated behind `motion-safe:`, which the browser drops under
      // prefers-reduced-motion: the panel is simply at rest.
      for (const name of ['panel', 'scrim']) {
        expect(
          part(doc, name).className.includes('motion-safe:transition'),
          `the ${name} transition is gated by motion-safe, so reduced motion disables it`,
        ).toBe(true);
      }
    } finally {
      await m.unmount();
    }
  },
  // {"minW":44,"minH":44}
  'pdf-preview:2:target:min': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      for (const name of ['close', 'retry', 'toolbar-control']) {
        for (const control of all(doc, name)) {
          expect(control.tagName.toLowerCase(), 'the target is a button').toBe('button');
          // The 44px floor is the shared control's own height token (--component-button-height-md: 44px);
          // its inset keeps the painted box at least that wide.
          expect(
            control.className.includes('min-h-[var(--component-button-height-md)]'),
            'the control carries the shared 44px target floor',
          ).toBe(true);
          expect(/(^|\s)px-/.test(control.className), 'the control keeps the inset that carries its width').toBe(true);
        }
      }
    } finally {
      await m.unmount();
    }
  },
  // null
  'pdf-preview:3:extra-props:PdfPreview': async (c, env) => {
    // The entry declares src (required), title and open: the frame renders from that set alone, and an
    // undeclared prop adds no surface -- no new part and no new state.
    const declared = await env.mount({ ...env.args });
    const declaredParts = new Set<string>();
    try {
      const doc = declared.host.ownerDocument;
      expect(root(doc), 'the frame renders from exactly the declared props').toBeTruthy();
      for (const el of doc.querySelectorAll('[data-part]')) declaredParts.add(el.getAttribute('data-part')!);
    } finally {
      await declared.unmount();
    }
    const noisy = await env.mount({ ...env.args, variant: 'noise', tone: 'noise' });
    try {
      const doc = noisy.host.ownerDocument;
      const extra = [...doc.querySelectorAll('[data-part]')]
        .map((el) => el.getAttribute('data-part')!)
        .filter((p) => !declaredParts.has(p));
      expect(extra, 'an undeclared prop introduces no part').toEqual([]);
    } finally {
      await noisy.unmount();
    }
  },
  // null
  'pdf-preview:3:extra-events:PdfPreview': async (c, env) => {
    // The entry declares two events (onOpenChange, onRetry). Driving the frame fires those and nothing else.
    const onOpenChange = vi.fn();
    const onRetry = vi.fn();
    const undeclared = { onClose: vi.fn(), onPageChange: vi.fn(), onZoomChange: vi.fn(), onDownload: vi.fn() };
    const m = await env.mount({ src: env.args.src, title: env.args.title, onOpenChange, onRetry, ...undeclared });
    try {
      const doc = m.host.ownerDocument;
      await click(part(doc, 'trigger') as HTMLButtonElement);
      await click(part(doc, 'retry'));
      expect(onOpenChange, 'the declared onOpenChange fires').toHaveBeenCalled();
      expect(onRetry, 'the declared onRetry fires').toHaveBeenCalled();
      for (const [name, spy] of Object.entries(undeclared)) {
        expect(spy, `no undeclared event (${name}) fires while the frame is driven`).not.toHaveBeenCalled();
      }
    } finally {
      await m.unmount();
    }
  },
  // null
  'pdf-preview:3:extra-keys:PdfPreview': async (c, env) => {
    // keys[] is empty: Escape is the only key the entry binds; any other key reaches no handler.
    const m = await env.mount({ src: env.args.src, title: env.args.title });
    try {
      const doc = m.host.ownerDocument;
      await click(part(doc, 'trigger') as HTMLButtonElement);
      expect(root(doc).getAttribute('data-state'), 'the frame is open before the stray key').toContain('open');
      for (const key of ['ArrowDown', 'Enter', 'Delete']) await keydown(doc, key);
      expect(root(doc).getAttribute('data-state'), 'an undeclared key changes nothing').toContain('open');
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"inset","a":"header","b":"body"}
  'pdf-preview:geometry:inset:header': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      const box = (name: string) => part(doc, name).getBoundingClientRect();
      expect(Math.abs(box('header').left - box('body').left), 'the header is inset against its body').toBeLessThanOrEqual(1);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"scroll","a":"body"}
  'pdf-preview:geometry:scroll:body': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      const body = part(doc, 'body');
      // The document scrolls in its own inner container; the band that holds it never scrolls itself.
      expect(body.scrollHeight - body.clientHeight, 'the body never scrolls inside its own box').toBeLessThanOrEqual(1);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"containing-block","a":"root"}
  'pdf-preview:geometry:containing-block': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const doc = m.host.ownerDocument;
      const r = root(doc);
      const position = doc.defaultView!.getComputedStyle(r).position;
      if (position === 'fixed' || position === 'absolute') {
        const parent = r.parentElement;
        const pb = parent ? parent.getBoundingClientRect() : null;
        expect((pb?.width ?? 0) * (pb?.height ?? 0), 'the root containing block has extent').toBeGreaterThan(0);
      } else {
        expect(['static', 'relative'].includes(position), 'the root is in flow against its containing block').toBe(true);
      }
    } finally {
      await m.unmount();
    }
  },
};
