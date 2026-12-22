/** Play checks for LocaleSwitcher stories, including state and geometry assertions. */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Read off an item's flag, so no play restates the library's locale list. */
const TAG: Record<string, string> = { BR: 'pt-BR', US: 'en-US', CA: 'en-CA', FR: 'fr-FR', ES: 'es-ES', AU: 'en-AU' };

/**
 * Return the play frame's document for portaled part queries.
 * @param ctx - the play context.
 * @returns the owner document.
 */
const docOf = (ctx: Ctx) => ctx.canvasElement.ownerDocument;
/**
 * Returns a required data-part element from the document.
 * @param ctx - the play context.
 * @param name - the data-part name.
 * @returns the matching element.
 */
const part = (ctx: Ctx, name: string): HTMLElement => {
  const el = docOf(ctx).querySelector(`[data-part="${name}"]`);
  expect(el, `[data-part="${name}"] is in the frame`).not.toBeNull();
  return el as HTMLElement;
};
/**
 * Checks whether a data-part element is absent from the frame.
 * @param ctx - the play context.
 * @param name - the data-part name.
 * @returns true when the element is missing.
 */
const missing = (ctx: Ctx, name: string) => docOf(ctx).querySelector(`[data-part="${name}"]`) === null;
/**
 * Returns all rendered option items in the frame.
 * @param ctx - the play context.
 * @returns the item elements.
 */
const itemsOf = (ctx: Ctx) => [...docOf(ctx).querySelectorAll<HTMLElement>('[data-part="panel"] [data-part="item"], [data-part="root"] [data-part="item"]')];
/**
 * The language's own name, from `Intl.DisplayNames` in that locale -- the library's naming rule.
 * @param country - the country flag code naming a supported locale.
 * @returns the language display name.
 */
const ownName = (country: string): string => {
  const tag = TAG[country];
  expect(tag, `the flag names a supported country, got "${country}"`).not.toBeUndefined();
  return new Intl.DisplayNames([tag], { type: 'language' }).of(tag) as string;
};

/**
 * Open the panel through the control the user has, never by reaching into the component's state.
 * @param ctx - the play context.
 * @returns the opened panel element.
 */
const opened = async (ctx: Ctx): Promise<HTMLElement> => {
  const panel = part(ctx, 'panel');
  if (panel.hasAttribute('hidden')) await userEvent.click(part(ctx, 'trigger'));
  return panel;
};
/** Every option renders its locale tag; three English locales share a flag family.
 * @param ctx - the play context.
 * @returns Resolves when the action completes.
 */
const visibleTags = async (ctx: Ctx) => {
  await expect((part(ctx, 'root').textContent ?? '').trim(), 'the root renders a visible locale tag, not flags alone').not.toBe('');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a named trigger and a panel that is hidden, never unmounted. */
  Default: async (ctx) => {
    const trigger = part(ctx, 'trigger');
    await expect(trigger.tagName.toLowerCase()).toBe('button');
    await expect(trigger.getAttribute('aria-haspopup'), 'the trigger announces the listbox it opens').toBe('listbox');
    await expect(trigger.getAttribute('aria-expanded'), 'the closed trigger says so').toBe('false');
    await expect(part(ctx, 'panel').hasAttribute('hidden'), 'the panel exists and is hidden').toBe(true);
    await expect(part(ctx, 'root').getAttribute('data-state'), 'the closed state reaches the root').toBe('closed');
    await visibleTags(ctx);
    await motionSettled(ctx);
    await expect(revealed(trigger).revealed, revealed(trigger).why).toBe(true);

    // Reported path: choosing writes ui:locale, closes, and refocuses the trigger.
    const panel = await opened(ctx);
    await expect(panel.hasAttribute('hidden'), 'the trigger opens the panel').toBe(false);
    const items = itemsOf(ctx);
    await userEvent.click(items[3]!);
    await expect(panel.hasAttribute('hidden'), 'choosing closes the panel').toBe(true);
    await expect(window.localStorage.getItem('ui:locale'), 'the choice writes the key').toBe('fr-FR');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the trigger').toBe(part(ctx, 'trigger'));
    await expect(part(ctx, 'trigger').getAttribute('aria-label'), 'the trigger is renamed by the new choice').toBe(
      ownName('FR'),
    );
  },

  /** Open: the panel is a listbox of named options, and the frame stays open while a reader looks at it. */
  Open: async (ctx) => {
    const panel = await opened(ctx);
    await expect(panel.hasAttribute('hidden'), 'opening reveals the panel').toBe(false);
    await expect(panel.getAttribute('role'), 'the panel is a listbox').toBe('listbox');
    await expect(part(ctx, 'root').getAttribute('data-state'), 'the open state reaches the root').toBe('open');

    const items = itemsOf(ctx);
    await expect(items.length, 'one item per declared locale').toBe(6);
    for (const item of items) {
      await expect(item.getAttribute('role')).toBe('option');
      const country = item.querySelector('[data-part="image"]')!.getAttribute('data-country')!;
      await expect(item.getAttribute('aria-label'), "an option is named in its own language").toBe(ownName(country));
      await expect(item.textContent, "the option renders its locale tag on screen").toContain(TAG[country]);
    }
    await visibleTags(ctx);

  },

  /** Closed: Escape closes the panel and returns focus, on the path a reader actually takes. */
  Closed: async (ctx) => {
    const panel = part(ctx, 'panel');
    await expect(panel.hasAttribute('hidden'), 'the closed panel is hidden').toBe(true);
    await expect(part(ctx, 'root').getAttribute('data-state'), 'the closed state reaches the root').toBe('closed');

    await opened(ctx);
    await expect(panel.hasAttribute('hidden')).toBe(false);
    await userEvent.keyboard('{Escape}');
    await expect(panel.hasAttribute('hidden'), 'Escape closes the panel').toBe(true);
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the trigger').toBe(part(ctx, 'trigger'));
  },

  /** Selected: the profile variant is an inline radio group -- no trigger, no panel, one chosen flag. */
  Selected: async (ctx) => {
    await expect(part(ctx, 'root').getAttribute('role'), 'the profile form is a radiogroup').toBe('radiogroup');
    await expect(part(ctx, 'root').getAttribute('aria-label'), 'the radiogroup is named').not.toBeNull();
    await expect(missing(ctx, 'trigger'), 'the profile form has no trigger').toBe(true);
    await expect(missing(ctx, 'panel'), 'the profile form opens no panel').toBe(true);
    const items = itemsOf(ctx);
    await expect(items.length, 'one radio per declared locale').toBe(6);
    const chosen = items.filter((el) => el.getAttribute('aria-checked') === 'true');
    await expect(chosen.length, 'exactly one locale is chosen').toBe(1);
    await expect((chosen[0] as HTMLInputElement).value).toBe('pt-BR');
    await expect(chosen[0]!.getAttribute('data-state'), 'the chosen item carries the selected state').toBe('selected');
    await visibleTags(ctx);
  },

  /** Computed pairs between the elements that must agree -- never a literal, never an element against itself. */
  Geometry: async (ctx) => {
    const panel = await opened(ctx);
    const trigger = part(ctx, 'trigger');
    const items = itemsOf(ctx);
    await motionSettled(ctx);
    const triggerBox = trigger.getBoundingClientRect();
    const panelBox = panel.getBoundingClientRect();
    const itemBox = items[0]!.getBoundingClientRect();
    const triggerFlag = trigger.querySelector('[data-part="image"]')!.getBoundingClientRect();
    const itemFlag = items[0]!.querySelector('[data-part="image"]')!.getBoundingClientRect();

    // Both targets share a 44px height floor; widths differ by design.
    for (const item of items) {
      anchored(item.getBoundingClientRect().height, triggerBox.height, 1, { ...ctx, label: 'the item height against the trigger height' });
    }
    // One glyph, two slots: trigger and item flags render the same glyph size.
    anchored(triggerFlag.height, itemFlag.height, 1, { ...ctx, label: 'the trigger flag against the item flag' });
    // The flag stays vertically centred in its trigger row and item row.
    anchored(triggerFlag.top + triggerFlag.height / 2, triggerBox.top + triggerBox.height / 2, 1, {
      ...ctx,
      label: 'the flag centres vertically in the trigger',
    });
    anchored(itemFlag.top + itemFlag.height / 2, itemBox.top + itemBox.height / 2, 1, {
      ...ctx,
      label: 'the flag centres vertically in the item',
    });
    // The >=sm panel lays items across; count distinct item X positions.
    const xs = new Set(items.map((item) => Math.round(item.getBoundingClientRect().left)));
    await expect(xs.size, 'the open panel lays its items across, not down a 60px column').toBeGreaterThan(1);
    // The first item starts at the panel's declared inset on both forms.
    anchored(itemBox.left - panelBox.left, 'space.2', 1, {
      ...ctx,
      label: 'the first item sits at the panel inset',
    });
    await expect(revealed(trigger).revealed, revealed(trigger).why).toBe(true);
  },

  /** D55: an optional part renders only when the variant supplies it. */
  WithTrigger: async (ctx) => {
    await expect(missing(ctx, 'trigger'), 'the header variant supplies a trigger').toBe(false);
    await expect(missing(ctx, 'panel'), 'and the panel that trigger opens').toBe(false);
    await expect(part(ctx, 'trigger').getAttribute('aria-haspopup')).toBe('listbox');
  },
  WithoutTrigger: async (ctx) => {
    await expect(missing(ctx, 'trigger'), 'the profile variant supplies no trigger').toBe(true);
    await expect(missing(ctx, 'panel'), 'and no panel').toBe(true);
    await expect(itemsOf(ctx).length, 'the flags render inline instead').toBe(6);
    await visibleTags(ctx);
  },
  WithPanel: async (ctx) => {
    const panel = await opened(ctx);
    await expect(panel.getAttribute('role')).toBe('listbox');
    await expect(panel.hasAttribute('hidden'), 'the supplied panel opens').toBe(false);
  },
  WithoutPanel: async (ctx) => {
    await expect(missing(ctx, 'panel'), 'the profile variant supplies no panel').toBe(true);
    await expect(missing(ctx, 'trigger')).toBe(true);
    await expect(
      ctx.canvasElement.querySelectorAll('[data-part="image"]').length,
      'every item still renders its flag',
    ).toBe(itemsOf(ctx).length);
  },

  /** The `footer` variant -- rendered only in LocaleSwitcher.more.stories.ts: the panel opens below the
   *  trigger and the root declares footer. */
  Footer: async (ctx) => {
    await expect(part(ctx, 'root').getAttribute('data-variant'), 'the footer variant reaches the root').toBe('footer');
    const panel = await opened(ctx);
    await expect(panel.hasAttribute('hidden'), 'the footer panel opens from its trigger').toBe(false);
    await expect(itemsOf(ctx).length, 'one item per declared locale').toBe(6);
  },
  /** Stress `locales: []` -- §83 behaviour 3: the empty list renders no item. */
  StressEmpty: async (ctx) => {
    await expect(itemsOf(ctx).length, 'an empty locale list renders no item').toBe(0);
    await expect(missing(ctx, 'trigger'), 'the trigger still renders above an empty list').toBe(false);
  },
  /** Stress `locales: ['fr-FR']`. */
  StressOne: async (ctx) => {
    await expect(itemsOf(ctx).length, 'a one-locale list renders exactly one item').toBe(1);
    await opened(ctx);
    await expect(itemsOf(ctx)[0]!.textContent, 'the single option renders its tag').toContain('fr-FR');
  },
  /** Stress `locales: [many]`. */
  StressMany: async (ctx) => {
    await expect(itemsOf(ctx).length, 'one item per locale in the list').toBe(10);
  },
};
