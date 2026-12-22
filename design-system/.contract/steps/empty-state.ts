// Steps for empty-state: one per prose fact. Each step asserts the fact its own case states, against the
// SHIPPED frame (empty-state/EmptyState.tsx). Geometry facts are read off the frame's declared carriers --
// jsdom lays nothing out, so a pixel band has nothing to sit in and the carrier is the reading.
import type { Step, Mounted, Env } from '../runtime';
import { defaultMessage } from '../../messages';
import { userEvent } from '@testing-library/user-event';

/** Fail with the case's own words, never a bare throw. */
const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };

/** A part by name, or a throw naming the part that is not in the frame. */
const need = (host: HTMLElement, part: string): HTMLElement => {
  const el = host.querySelector(`[data-part="${part}"]`);
  check(el, `the ${part} part is not in the frame`);
  return el as HTMLElement;
};

const rootOf = (host: HTMLElement): HTMLElement => need(host, 'root');
const tokenSet = (el: HTMLElement, attr: string): Set<string> =>
  new Set((el.getAttribute(attr) ?? '').split(/\s+/).filter(Boolean));

/** Mount one set of args, run the body, always unmount. */
const withFrame = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"icon is set","observe":"the icon part renders that named glyph"}
  'empty-state:2:prop:icon': async (_c, env) => {
    // A name the registry carries draws a glyph; a name it does not carries the empty box the part owes,
    // and never a stand-in -- so the two frames must differ exactly by whether the glyph was drawn.
    let drawn = -1;
    let emptyName = -1;
    await withFrame(env, { icon: 'folder' }, (m) => { drawn = need(m.host, 'icon').childElementCount; });
    await withFrame(env, { icon: 'not-a-pack-glyph' }, (m) => { emptyName = need(m.host, 'icon').childElementCount; });
    check(drawn > 0, 'icon="folder" drew no glyph');
    check(emptyName === 0, 'an unknown icon name drew a glyph the registry does not carry');
  },

  // {"when":"title is set","observe":"the header element's text equals title and names the state"}
  'empty-state:2:prop:title': async (_c, env) => {
    const title = 'No projects yet';
    await withFrame(env, { title }, (m) => {
      const header = need(m.host, 'header');
      check(header.textContent === title, `the header text is "${header.textContent}", not the title`);
      // The declared naming channel: the region is named by its header, and the name IS the title.
      const labelledby = rootOf(m.host).getAttribute('aria-labelledby');
      check(labelledby, 'the region is not named by its header');
      const named = m.host.ownerDocument.getElementById(labelledby as string);
      check(named?.textContent === title, 'the region name is not the title');
    });
  },

  // {"when":"description is set","observe":"the body element's text equals description"}
  'empty-state:2:prop:description': async (_c, env) => {
    const description = 'Create your first project to start tracking its work.';
    await withFrame(env, { description }, (m) => {
      const body = need(m.host, 'body');
      check(body.textContent === description, `the body text is "${body.textContent}", not the description`);
    });
  },

  // {"when":"action is set","observe":"the trigger part renders and its activation calls action"}
  'empty-state:2:prop:action': async (_c, env) => {
    let calls = 0;
    await withFrame(env, { action: () => { calls += 1; } }, async (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      check(!trigger.hidden, 'the trigger is hidden while action is set');
      trigger.click();
      check(calls === 1, `activating the trigger called action ${calls} times`);
    });
  },

  // {"when":"actionLabel='Create project' with action set","observe":"the trigger part's text equals actionLabel; unset, it is the messages catalogue's empty-state action default"}
  'empty-state:2:prop:actionLabel': async (_c, env) => {
    const fallback = defaultMessage('empty-state', 'action');
    await withFrame(env, { action: () => {}, actionLabel: 'Create project' }, (m) => {
      check(need(m.host, 'trigger').textContent === 'Create project', 'the trigger text is not actionLabel');
    });
    await withFrame(env, { action: () => {} }, (m) => {
      check(need(m.host, 'trigger').textContent === fallback, `unset actionLabel did not fall back to the catalogue default ("${fallback}")`);
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'empty-state:2:part:icon': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const icons = m.host.querySelectorAll('[data-part="icon"]');
      check(icons.length === 1, `the frame carries ${icons.length} icon parts, not one`);
      check((icons[0] as Element).tagName.toLowerCase() === 'svg', 'the icon part is not an svg');
    });
  },

  // {"element":"h2","multiplicity":"one"}
  'empty-state:2:part:header': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const headers = m.host.querySelectorAll('[data-part="header"]');
      check(headers.length === 1, `the frame carries ${headers.length} header parts, not one`);
      check((headers[0] as Element).tagName.toLowerCase() === 'h2', 'the header part is not an h2');
    });
  },

  // {"element":"p","multiplicity":"one"}
  'empty-state:2:part:body': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const bodies = m.host.querySelectorAll('[data-part="body"]');
      check(bodies.length === 1, `the frame carries ${bodies.length} body parts, not one`);
      check((bodies[0] as Element).tagName.toLowerCase() === 'p', 'the body part is not a p');
    });
  },

  // {"element":"button","multiplicity":"one"}
  'empty-state:2:part:trigger': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const triggers = m.host.querySelectorAll('[data-part="trigger"]');
      check(triggers.length === 1, `the frame carries ${triggers.length} trigger parts, not one`);
      check((triggers[0] as Element).tagName.toLowerCase() === 'button', 'the trigger part is not a button');
    });
  },

  // null
  'empty-state:2:state:empty': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      check(tokenSet(rootOf(m.host), 'data-state').has('empty'), 'the root does not carry the empty state');
    });
  },

  // "status"
  'empty-state:2:a11y:role': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      check(rootOf(m.host).getAttribute('role') === 'status', 'the root is not a status region');
    });
  },

  // "activates the action"
  'empty-state:2:keyboard:Enter': async (_c, env) => {
    let calls = 0;
    const user = userEvent.setup();
    await withFrame(env, { action: () => { calls += 1; } }, async (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      trigger.focus();
      await user.keyboard('{Enter}');
      check(calls === 1, `Enter called the action ${calls} times`);
    });
  },

  // "activates the action"
  'empty-state:2:keyboard:Space': async (_c, env) => {
    let calls = 0;
    const user = userEvent.setup();
    await withFrame(env, { action: () => { calls += 1; } }, async (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      trigger.focus();
      await user.keyboard(' ');
      check(calls === 1, `Space called the action ${calls} times`);
    });
  },

  // "no motion"
  'empty-state:2:motion:reducedMotion': async (_c, env) => {
    // Motion the frame keeps under reduced motion must be GUARDED (`motion-safe:`) or the pack's own
    // ambient `ds-*` layer; an unprefixed Tailwind motion utility on a node this component authors is
    // motion that runs whatever the preference says.
    const MOTION = /^(animate-|transition$|transition-|scale-|translate-|rotate-)/;
    await withFrame(env, env.args, (m) => {
      const own = [rootOf(m.host), need(m.host, 'header'), need(m.host, 'body')];
      const bare = own.flatMap((el) => [...el.classList]).filter((t) => !t.includes(':') && MOTION.test(t));
      check(bare.length === 0, `unguarded motion utility under reduced motion: ${bare.join(', ')}`);
    });
  },

  // {"minW":44,"minH":44}
  'empty-state:2:target:min': async (_c, env) => {
    // 11 x 0.25rem = 2.75rem = 44px at the 16px root: the trigger's declared touch floor.
    await withFrame(env, env.args, (m) => {
      const cls = need(m.host, 'trigger').classList;
      check(cls.contains('min-h-11') && cls.contains('min-w-11'), 'the trigger does not declare the 44px floor');
    });
  },

  // null
  'empty-state:3:extra-props:EmptyState': async (_c, env) => {
    // The contract's props are icon/title/description/action/actionLabel. None may reach the DOM as an
    // attribute, and no `data-*` hook beyond the three the frame declares may appear.
    const HOOKS = ['data-ui', 'data-part', 'data-state', 'data-variant', 'data-fallback'];
    const PROPS = ['icon', 'title', 'description', 'action', 'actionlabel', 'action-label'];
    await withFrame(env, env.args, (m) => {
      const names = [...rootOf(m.host).attributes].map((a) => a.name);
      const extraHooks = names.filter((n) => n.startsWith('data-') && !HOOKS.includes(n));
      const leaked = names.filter((n) => PROPS.includes(n.toLowerCase()));
      check(extraHooks.length === 0 && leaked.length === 0, `undeclared prop surface on the root: ${[...extraHooks, ...leaked].join(', ')}`);
    });
  },

  // null
  'empty-state:3:extra-events:EmptyState': async (_c, env) => {
    // The contract declares no events; the one action is bound at the trigger alone, so a click on the
    // root must not reach it.
    let calls = 0;
    await withFrame(env, { action: () => { calls += 1; } }, (m) => {
      rootOf(m.host).click();
      check(calls === 0, 'a click on the root reached the action -- an event the contract does not declare');
      need(m.host, 'trigger').click();
      check(calls === 1, 'the trigger did not carry the one declared activation');
    });
  },

  // null
  'empty-state:3:extra-keys:EmptyState': async (_c, env) => {
    // The contract declares no keys; keydown is handled only where the trigger is, never by the root.
    let calls = 0;
    const user = userEvent.setup();
    await withFrame(env, { action: () => { calls += 1; } }, async (m) => {
      rootOf(m.host).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      check(calls === 0, 'a keydown on the root reached the action -- a key the contract does not declare');
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      trigger.focus();
      await user.keyboard('{Enter}');
      check(calls === 1, 'the trigger did not carry the one declared activation');
    });
  },

  // {"kind":"inset","a":"header","b":"body"}
  'empty-state:geometry:inset:header': async (_c, env) => {
    // Header and body share ONE inset and ONE width carrier: the frame gives both the same full-width
    // column (`w-full`) and the same `wrap` text policy, so the two blocks cannot disagree on an inset.
    await withFrame(env, env.args, (m) => {
      const header = need(m.host, 'header');
      const body = need(m.host, 'body');
      check(header.classList.contains('w-full') && body.classList.contains('w-full'), 'header and body do not share the full-width inset');
      check(header.getAttribute('data-text') === 'wrap' && body.getAttribute('data-text') === 'wrap', 'header and body do not share the wrap text policy');
    });
  },

  // {"kind":"glyph","a":"icon"}
  'empty-state:geometry:glyph:icon': async (_c, env) => {
    // The icon part draws an actual glyph mark when named -- a real node, not an empty slot.
    await withFrame(env, { icon: 'folder' }, (m) => {
      const icon = need(m.host, 'icon');
      check(icon.tagName.toLowerCase() === 'svg', 'the icon part is not an svg glyph');
      check(icon.childElementCount > 0, 'the icon part drew no glyph');
    });
  },

  // {"kind":"scroll","a":"body"}
  'empty-state:geometry:scroll:body': async (_c, env) => {
    // The body is the frame's scroll carrier: its content wraps rather than clipping, so nothing is
    // truncated out of the box it was given.
    const CLIP = ['truncate', 'overflow-hidden', 'overflow-clip', 'whitespace-nowrap'];
    await withFrame(env, env.args, (m) => {
      const body = need(m.host, 'body');
      const clipping = [...body.classList].filter((t) => CLIP.includes(t));
      check(clipping.length === 0, `the body clips its content: ${clipping.join(', ')}`);
      check(body.getAttribute('data-text') === 'wrap', 'the body does not declare that its text wraps');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'empty-state:geometry:containing-block': async (_c, env) => {
    // The root is the containing block of the frame: it is in normal flow (never pinned out of it) and
    // declares the full width it hands its own stack.
    const PINNED = ['absolute', 'fixed'];
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      const pinned = [...root.classList].filter((t) => PINNED.includes(t));
      check(pinned.length === 0, `the root is taken out of flow: ${pinned.join(', ')}`);
      check(root.classList.contains('w-full'), 'the root does not declare the width its stack fills');
    });
  },

  // {"element":"img","multiplicity":"one"}
  'empty-state:2:part:illustration': async (_c, env) => {
    await withFrame(env, { illustration: 'inbox', variant: 'compact', theme: 'light' }, (m) => {
      const ill = need(m.host, 'illustration');
      check(ill.tagName.toLowerCase() === 'img', 'the illustration part is an img');
      check(!ill.hidden, 'a registered illustration is visible');
      check((ill.getAttribute('src') ?? '').startsWith('data:image/svg+xml'), 'the illustration resolves to its asset source');
      check(ill.getAttribute('data-asset-key') === 'inbox', 'the illustration exposes its asset key');
      check(ill.getAttribute('data-variant') === 'compact', 'the compact variant selects the compact asset');
    });
  },

  // {"element":"img","multiplicity":"one"}
  'empty-state:2:part:image': async (_c, env) => {
    await withFrame(env, { imageSrc: 'data:image/png;base64,AAAA', imageAlt: 'Team photo' }, (m) => {
      const img = need(m.host, 'image');
      check(img.tagName.toLowerCase() === 'img', 'the image part is an img');
      check(!img.hidden, 'a supplied image is visible');
      check(img.getAttribute('alt') === 'Team photo', 'the image part carries imageAlt');
    });
  },

  // {"element":"button","multiplicity":"one"}
  'empty-state:2:part:secondary': async (_c, env) => {
    let called = 0;
    await withFrame(env, { secondaryAction: () => { called += 1; }, secondaryActionLabel: 'Learn more' }, async (m) => {
      const secondary = need(m.host, 'secondary');
      check(secondary.tagName.toLowerCase() === 'button', 'the secondary part is a button');
      secondary.click();
      check(called === 1, 'the secondary action fires its callback');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'empty-state:2:part:comic-box': async (_c, env) => {
    await withFrame(env, { comicBox: true, comicContent: 'Comic strip' }, (m) => {
      const box = need(m.host, 'comic-box');
      check(box.tagName.toLowerCase() === 'div', 'the comic-box part is a div');
      check(box.textContent?.includes('Comic strip'), 'the comic box renders its content');
      check(box.getAttribute('data-comic-box') === 'true', 'the comic box exposes its enabled state');
    });
  },

  // {"via":"activate","on":"secondary"}
  'empty-state:2:event:onSecondaryAction': async (_c, env) => {
    let fired = 0;
    await withFrame(env, { onSecondaryAction: () => { fired += 1; }, secondaryActionLabel: 'Dismiss' }, async (m) => {
      need(m.host, 'secondary').click();
      check(fired === 1, 'activating the secondary part emits onSecondaryAction once');
    });
  },

};
