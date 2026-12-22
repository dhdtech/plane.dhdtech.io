/** Variant frames for SocialLoginButton: appearance, shape, intent and short provider variants. */
import { expect } from 'storybook/test';
import { SocialLoginButton } from '../index';
import { defaultMessage } from '../messages';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Returns the root element. @param c - context. @returns root or null. */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/** Returns the trimmed label text. @param c - context. @returns label text. */
const labelOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="label"]')?.textContent?.trim() ?? '';
/** Returns the canvas window. @param c - context. @returns the window. */
const view = (c: Ctx) => c.canvasElement.ownerDocument.defaultView!;

/**
 * The theme the component resolves: `data-theme` on `<html>`, else the OS reading.
 *
 * @param c - the play context.
 * @returns the resolved theme.
 */
const themeOf = (c: Ctx): 'light' | 'dark' => {
  const declared = c.canvasElement.ownerDocument.documentElement.getAttribute('data-theme');
  if (declared) return declared === 'dark' ? 'dark' : 'light';
  return view(c).matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

/**
 * The browser's own normalisation of a colour, so values compare equal.
 *
 * @param c - the play context.
 * @param value - the declared colour value.
 * @returns the computed rgb string.
 */
const rgb = (c: Ctx, value: string): string => {
  const doc = c.canvasElement.ownerDocument;
  const probe = doc.createElement('div');
  probe.style.backgroundColor = value;
  doc.body.appendChild(probe);
  const out = view(c).getComputedStyle(probe).backgroundColor;
  probe.remove();
  return out;
};

/** The declared `providers.<id>.palette.brand.<theme>.fill`, the one component-level exception to the tokens. */
const BRAND_FILL: Record<string, Record<'light' | 'dark', string>> = {
  google: { light: '#FFFFFF', dark: '#131314' },
  microsoft: { light: '#FFFFFF', dark: '#2F2F2F' },
  apple: { light: 'black', dark: 'black' },
  github: { light: 'black', dark: 'white' },
  facebook: { light: '#1877F2', dark: '#1877F2' },
  linkedin: { light: 'white', dark: 'white' },
};

/**
 * Asserts the label resolves to a message key.
 *
 * @param c - the play context.
 * @param key - the message key.
 * @returns the assertion result.
 */
const labelIs = (c: Ctx, key: string) =>
  expect(labelOf(c), `the label renders the ${key} message`).toBe(defaultMessage('social-login-button', key));
/**
 * Asserts the root paints the declared provider fill.
 *
 * @param c - the play context.
 * @param provider - the provider id.
 * @returns the assertion result.
 */
const fillIs = (c: Ctx, provider: string) =>
  expect(
    view(c).getComputedStyle(rootOf(c)!).backgroundColor,
    'the root paints the declared palette fill',
  ).toBe(rgb(c, BRAND_FILL[provider][themeOf(c)]));

const meta = {
  title: 'Buttons & Actions/SocialLoginButton',
  component: SocialLoginButton,
  parameters: { layout: 'padded', ds: { id: 'social-login-button' } },
};
export default meta;

/** Appearance `brand`: the provider's own palette, its light/dark fill read off the resolved theme. */
export const AppearanceBrand = {
  args: { provider: 'apple', appearance: 'brand' },
  play: async (ctx: Ctx) => {
    await labelIs(ctx, 'appleContinue');
    await fillIs(ctx, 'apple');
  },
};

/** Appearance `mono`: black-and-white, the mark and the label on one tile for every provider. */
export const AppearanceMono = {
  args: { provider: 'github', appearance: 'mono' },
  play: async (ctx: Ctx) => {
    await labelIs(ctx, 'githubContinue');
    // `mono` is white in both themes for every provider.
    await expect(view(ctx).getComputedStyle(rootOf(ctx)!).backgroundColor, 'mono paints the mono tile').toBe(
      rgb(ctx, 'white'),
    );
  },
};

/** Appearance `minimal`: the library's own outline tokens, intrinsic width, no provider palette. */
export const AppearanceMinimal = {
  args: { provider: 'google', appearance: 'minimal' },
  play: async (ctx: Ctx) => {
    await labelIs(ctx, 'googleName');
    // The one appearance the library paints: no inline palette, intrinsic width.
    await expect(rootOf(ctx)!.style.backgroundColor, 'minimal paints no provider palette').toBe('');
    await expect(rootOf(ctx)!.className, 'minimal takes its intrinsic width').toContain('w-auto');
  },
};

/** Shape `pill` on a provider whose declared shapes include it: the corner is half the height. */
export const ShapePill = {
  args: { provider: 'github', shape: 'pill' },
  play: async (ctx: Ctx) => {
    await labelIs(ctx, 'githubContinue');
    await expect(rootOf(ctx)!.className, 'the pill frame takes the full radius').toContain('rounded-full');
  },
};

/** Intent `signIn`: the label is the provider's signIn message. */
export const IntentSignIn = {
  args: { provider: 'google', intent: 'signIn' },
  play: async (ctx: Ctx) => {
    await labelIs(ctx, 'googleSignIn');
  },
};

/** Intent `signUp`: the label is the provider's signUp message. */
export const IntentSignUp = {
  args: { provider: 'google', intent: 'signUp' },
  play: async (ctx: Ctx) => {
    await labelIs(ctx, 'googleSignUp');
  },
};

/** `short` on Microsoft, the one provider that publishes a short title. */
export const ShortMicrosoft = {
  args: { provider: 'microsoft', short: true },
  play: async (ctx: Ctx) => {
    await labelIs(ctx, 'microsoftSignInShort');
  },
};

/** Microsoft takes the corners every other provider has. */
export const MicrosoftCorners = {
  args: { provider: 'microsoft', appearance: 'minimal' },
  play: async (ctx: Ctx) => {
    await expect(rootOf(ctx)!.className).toContain('rounded-none');
  },
};
