/** Story data for PageTransition; the generated stories read these exports and nothing else. */
import { createElement, useState, type ReactNode } from 'react';

export const ROUTES = ['inbox', 'settings'] as const;
export type Route = (typeof ROUTES)[number];

/**
 * One fake page. Two of these are what every pattern is demonstrated against.
 * @param props - the current route and the navigate callback.
 * @returns the rendered page element.
 */
export function FakePage({ route, onNavigate }: { route: Route; onNavigate: () => void }): ReactNode {
  const other: Route = route === 'inbox' ? 'settings' : 'inbox';
  return createElement(
    'section',
    { className: 'flex h-full flex-col gap-4 bg-surface-raised p-6', 'data-page-route': route },
    createElement('h2', { className: 'text-heading font-semibold text-text-heading' }, route === 'inbox' ? 'Inbox' : 'Cycle 12 — Sprint 4'),
    createElement(
      'p',
      { className: 'text-body text-text-muted' },
      route === 'inbox' ? 'Twelve work items are waiting on you.' : 'Payments module — 24 work items in flight.',
    ),
    createElement(
      'button',
      {
        type: 'button',
        className:
          'min-h-[var(--component-field-height)] w-fit rounded-md border-[length:var(--border-width-hairline)] border-border-strong bg-surface-brand px-4 text-body text-text-on-brand ' +
          'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)]',
        onClick: onNavigate,
      },
      `Open ${other}`,
    ),
  );
}

/** The wrapped outlet: two fake pages and the control that navigates between them. The control IS the
 *  consumer's router here -- it publishes the navigation signal the component observes, which is the only
 *  route channel this library accepts (it never registers a route of its own).
 * @param props - the optional initial route.
 * @returns the rendered outlet element.
 */
export function RouteOutlet({ initial = 'inbox' }: { initial?: string }): ReactNode {
  const [route, setRoute] = useState(initial);
  const next = route === 'inbox' ? 'settings' : 'inbox';
  return createElement(
    'section',
    { className: 'flex h-full flex-col gap-4 bg-surface-raised p-6', 'data-page-route': route },
    createElement(
      'h2',
      { className: 'text-heading font-semibold text-text-heading' },
      route === 'inbox' ? 'Inbox' : 'Cycle 12 — Sprint 4',
    ),
    createElement(
      'p',
      { className: 'text-body text-text-muted' },
      route === 'inbox' ? 'Twelve work items are waiting on you.' : 'Payments module — 24 work items in flight.',
    ),
    createElement(
      'button',
      {
        type: 'button',
        className:
          'min-h-[var(--component-field-height)] w-fit rounded-md border-[length:var(--border-width-hairline)] border-border-strong bg-surface-brand px-4 text-body text-text-on-brand ' +
          'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)]',
        onClick: () => {
          setRoute(next);
          window.dispatchEvent(new PopStateEvent('popstate', { state: { route: next } }));
        },
      },
      route === 'inbox' ? 'Open cycle' : 'Back to inbox',
    ),
  );
}

export const stateArgs: Record<string, Record<string, unknown>> = {
  // The shortest contract run, so a play sees it end inside one test.
  default: { pattern: 'curtain', duration: 1200, children: createElement(RouteOutlet, { initial: 'inbox' }) },
  // `running` has no prop driver; its play drives navigation with empty args.
  running: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    children: createElement(
      'p',
      { className: 'text-body text-text-body' },
      'A wrapped outlet whose copy runs well past a phone width, twice over, so the transition is measured against ' +
        'a page that cannot shrink to fit — the pattern must still cover and reveal it whole.',
    ),
  },
  emoji: { children: createElement('p', { className: 'text-body' }, '🎬 Inbox — 12 waiting') },
  diacritics: { children: createElement('p', { className: 'text-body' }, 'Configurações — ação concluída') },
  rtl: { children: createElement('p', { className: 'text-body', dir: 'rtl' }, 'صندوق الوارد') },
};
