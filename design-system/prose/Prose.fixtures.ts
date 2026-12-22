/** Story data for Prose: one long-form article with headings, lists, a quote, code and a link. */
import { createElement as h, type ReactNode } from 'react';

const article = (): ReactNode => [
  h('h1', { key: 'h1' }, 'Foundations of clear writing'),
  h(
    'p',
    { key: 'lead' },
    'Long-form content reads consistently at every size and weight, with ',
    h('strong', { key: 'strong' }, 'strong emphasis'),
    ' and inline ',
    h('code', { key: 'code' }, 'code'),
    ' styled from the prose tokens.',
  ),
  h('h2', { key: 'h2' }, 'Structure'),
  h(
    'p',
    { key: 'body' },
    'Headings, lists and quotations inherit the prose scale and keep their declared line-height.',
  ),
  h(
    'ul',
    { key: 'ul' },
    h('li', { key: 'li1' }, 'Every heading level reads from its type token.'),
    h('li', { key: 'li2' }, 'Lists use the document scale with token-driven spacing.'),
  ),
  h('blockquote', { key: 'bq' }, 'A quotation is set apart with a token border and muted ink.'),
  h('pre', { key: 'pre' }, h('code', { key: 'pre-code' }, 'const prose = true;')),
  h(
    'p',
    { key: 'link-row' },
    'Read the ',
    h('a', { key: 'a', href: 'https://example.com/docs' }, 'documentation'),
    ' for the full token reference.',
  ),
];

const short = (): ReactNode => [h('p', { key: 'p' }, 'A short paragraph at the compact prose size.')];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { size: 'base', children: article() },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    size: 'base',
    children: [
      h('p', { key: 'p' }, 'A long paragraph that must wrap without clipping or mid-word overflow. '.repeat(6)),
    ],
  },
  sm: { size: 'sm', children: short() },
  lg: { size: 'lg', children: article() },
};
