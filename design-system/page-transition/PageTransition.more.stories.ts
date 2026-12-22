/** Additional Storybook stories for the PageTransition component. */
// One story per pattern wrapping two fake pages with a navigation control between.
import { createElement, useState, type ReactNode } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { PageTransition } from '../index';
import { FakePage, ROUTES, type Route } from './PageTransition.fixtures';

const DURATION = 1200;

/**
 * Inline router holding the route and re-rendering the outlet with a route key.
 * @param props - Component props containing the transition pattern.
 * @returns Routed PageTransition element.
 */
function Demo({ pattern }: { pattern: string }): ReactNode {
  const [route, setRoute] = useState<Route>('inbox');
  const go = () => setRoute((r) => (r === 'inbox' ? 'settings' : 'inbox'));
  return createElement(
    PageTransition,
    { pattern: pattern as never, duration: DURATION },
    createElement(FakePage, { key: route, route, onNavigate: go }),
  );
}

type Ctx = { canvasElement: HTMLElement };
/**
 * Find the root part element in the canvas.
 * @param ctx - Story context with the canvas element.
 * @returns Root element.
 */
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement;
/**
 * Find the incoming or outgoing page element in the canvas.
 * @param ctx - Story context with the canvas element.
 * @param which - Page side to query.
 * @returns Page element or null.
 */
const pageOf = (ctx: Ctx, which: 'incoming' | 'outgoing') =>
  ctx.canvasElement.querySelector(`[data-page="${which}"]`) as HTMLElement | null;
/**
 * Read the route attribute of a page element.
 * @param el - Page element or null.
 * @returns Route string or null.
 */
const routesIn = (el: HTMLElement | null) => el?.querySelector('[data-page-route]')?.getAttribute('data-page-route') ?? null;
/**
 * Find the navigation button inside a page element.
 * @param el - Page element or null.
 * @returns Navigation button element.
 */
const navIn = (el: HTMLElement | null) => el?.querySelector('button') as HTMLButtonElement;

/**
 * Assert both pages exist mid-transition with different routes and only incoming survives.
 * @param ctx - Story context with the canvas element.
 * @param first - Route shown before navigation.
 * @param second - Route shown after navigation.
 * @returns Resolves when the assertions pass.
 */
const demonstrates = async (ctx: Ctx, first: string, second: string) => {
  const root = rootOf(ctx);
  const before = pageOf(ctx, 'incoming');
  await expect(routesIn(before), 'the outgoing page is the route that was on screen').toBe(first);
  await userEvent.click(navIn(before)!);
  await waitFor(() => expect(root.getAttribute('data-state')).toBe('running'), { timeout: 4000 });
  const outgoing = pageOf(ctx, 'outgoing');
  const incoming = pageOf(ctx, 'incoming');
  await expect(outgoing, 'the outgoing page is still mounted mid-transition').not.toBeNull();
  await expect(incoming, 'the incoming page is mounted mid-transition').not.toBeNull();
  await expect(routesIn(outgoing), 'the retained page is the one that was on screen').toBe(first);
  await expect(routesIn(incoming), 'the incoming page is the route that arrived').toBe(second);
  await waitFor(() => expect(root.getAttribute('data-state'), 'the run ends').toBeNull(), { timeout: 4000 });
  await expect(pageOf(ctx, 'outgoing'), 'the outgoing page is removed at the end').toBeNull();
  await expect(routesIn(pageOf(ctx, 'incoming')), 'the incoming page is what is left').toBe(second);
};

/**
 * Build a story definition for one transition pattern.
 * @param name - Story name.
 * @param pattern - Transition pattern name.
 * @param first - Route shown before navigation.
 * @param second - Route shown after navigation.
 * @returns Story definition object.
 */
const story = (name: string, pattern: string, first: string, second: string) => ({
  name,
  args: { pattern },
  parameters: { layout: 'padded' },
  render: (args: { pattern: string }) => createElement(Demo, args),
  play: async (ctx: Ctx) => demonstrates(ctx, first, second),
});

const meta = { title: 'Navigation/PageTransition', parameters: { ds: { id: 'page-transition' } } };
export default meta;

export const Curtain = story('Curtain', 'curtain', 'inbox', 'settings');
export const Iris = story('Iris', 'iris', 'inbox', 'settings');
export const Train = story('Train', 'train', 'inbox', 'settings');
export const Dive = story('Dive', 'dive', 'inbox', 'settings');

/** `randomize` picks at NAVIGATION time and never repeats the pattern the previous navigation played. */
export const Randomize = {
  args: { pattern: 'randomize' },
  parameters: { layout: 'padded' },
  render: (args: { pattern: string }) => createElement(Demo, args),
  play: async (ctx: Ctx) => {
    const root = rootOf(ctx);
    const played: string[] = [];
    for (let i = 0; i < 2; i++) {
      const outgoing = pageOf(ctx, 'incoming');
      await userEvent.click(navIn(outgoing)!);
      await waitFor(() => expect(root.getAttribute('data-state')).toBe('running'), { timeout: 4000 });
      const chosen = root.getAttribute('data-pattern');
      await expect(chosen, 'the pattern it picked is one of the four').not.toBeNull();
      await expect((ROUTES as readonly string[]).includes(routesIn(pageOf(ctx, 'incoming')) ?? ''), 'the route moved').toBe(true);
      played.push(String(chosen));
      await waitFor(() => expect(root.getAttribute('data-state'), 'the run ends').toBeNull(), { timeout: 4000 });
    }
    await expect(played[0], 'two consecutive navigations never play the same pattern').not.toBe(played[1]);
    await expect(root.getAttribute('data-pattern'), 'the revealed pattern is the one that just played').toBe(played[1]);
  },
};
