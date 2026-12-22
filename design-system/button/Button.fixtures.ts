/** Story data for Button used by the generated stories. */
import { createElement } from 'react';

/**
 * Build a leading glyph, handed in as a child: the `icon` part is composition, never a declared prop.
 *
 * @param key - React key for the glyph element.
 * @returns The inline SVG check glyph.
 */
const glyph = (key: string) =>
  createElement(
    'svg',
    { key, viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 2, 'aria-hidden': true },
    createElement('path', { d: 'M20 6 9 17l-5-5' }),
  );

/** A whole label: one line, in full. Stress copy exercises the pt-BR/es +30 % width case. */
export const LABEL = 'Save changes';

export const variantArgs: Record<string, Record<string, unknown>> = {
  primary: { children: LABEL, variant: 'primary' },
  secondary: { children: LABEL, variant: 'secondary' },
  outline: { children: LABEL, variant: 'outline' },
  ghost: { children: LABEL, variant: 'ghost' },
  danger: { children: LABEL, variant: 'danger' },
  'error-fill': { children: LABEL, variant: 'error-fill' },
  'error-outline': { children: LABEL, variant: 'error-outline' },
  tertiary: { children: LABEL, variant: 'tertiary' },
  link: { children: LABEL, variant: 'link' },
};

/** The size, block and bare switches the enum's variants are read against. */
export const sizeArgs: Record<string, Record<string, unknown>> = {
  sm: { children: LABEL, size: 'sm' },
  base: { children: LABEL, size: 'base' },
  lg: { children: LABEL, size: 'lg' },
  xl: { children: LABEL, size: 'xl' },
};
export const modifierArgs: Record<string, Record<string, unknown>> = {
  block: { children: LABEL, block: true },
  bare: { children: LABEL, bare: true },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { children: [glyph('leading'), LABEL] },
  loading: { loading: true },
  disabled: { disabled: true },
  // active is pointer-held and has no prop driver; its play drives the pressed frame.
  active: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { children: [LABEL + ' — and a considerably longer tail to push the whole label past a phone width'] },
  emoji: { children: ['✅ ' + LABEL] },
  diacritics: { children: ['Salvar alterações — ação'] },
  rtl: { children: ['حفظ التغييرات'] },
};
