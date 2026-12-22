/** Story data for MessagesProvider; the generated stories read these exports. */
import { createElement } from 'react';
import { useMessages } from './context';
import { useTranslator } from '../messages';
import { TenantSwitcher } from '../tenant-switcher/TenantSwitcher';
import type { TenantScope } from '../types';

/** A non-production scope: the marker's absence is production's own signal, so staging draws one. */
const STAGING: TenantScope = {
  id: 'messages-provider-staging',
  name: 'Plane HQ — Staging',
  environment: 'staging',
  riskState: 'normal',
};

/**
 * The frame: a real, catalogued component whose copy resolves through the provider's context (`useCore`'s
 * `env.t` reads it), so the `messages` override has to reach a SHIPPED component -- not just a consumer
 * built inside this file. The four spans keep covering the other two contract behaviours: a key the block
 * omits falls back to English, and a named placeholder interpolates.
 *
 * @returns The sample element.
 */
const Sample = () => {
  const t = useMessages();
  return createElement(
    'div',
    { className: 'flex flex-col gap-2 text-body text-text-body' },
    createElement(TenantSwitcher, {
      key: 'switcher',
      id: 'messages-provider-sample',
      scope: STAGING,
      scopes: [STAGING],
    }),
    createElement('span', { 'data-sample': 'notifications-title' }, t('notifications-list')('title')),
    createElement('span', { 'data-sample': 'mark-all-read' }, t('notifications-list')('markAllRead')),
    createElement('span', { 'data-sample': 'toast-dismiss' }, t('toast')('dismiss')),
    createElement(
      'span',
      { 'data-sample': 'range' },
      t('paginated-table')('range', { from: 1, to: 25, total: 340 }),
    ),
  );
};

/**
 * Two locale blocks and one resolved locale. `en-US` overrides keys -- including `tenant-switcher.staging`,
 * which a real component draws -- so the frame proves BOTH halves of the contract: the locale resolves to
 * the block it names, and a key the block omits still renders its English default.
 */
export const CATALOG = {
  'en-US': {
    'notifications-list': { markAllRead: 'Mark every one read' },
    toast: { dismiss: 'Dismiss this' },
    'tenant-switcher': { staging: 'PRE-RELEASE' },
  },
  'pt-BR': {
    'notifications-list': { title: 'Notificações', markAllRead: 'Marcar todas como lidas' },
    toast: { dismiss: 'Dispensar' },
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { locale: 'en-US', messages: CATALOG, children: createElement(Sample) },
};

/**
 * The RESIDENT frame: what a reader opening the story came for. The contract's own probe frame
 * (`stateArgs`) answers a test harness -- five samples and a shipped switcher with no caption -- and the
 * contract suite keeps mounting it directly. This frame is one consumer, one message, and the line saying
 * where the message came from. Keeping the two apart keeps both honest.
 *
 * @returns The consumer element.
 */
const StoryConsumer = () => {
  const t = useTranslator('notifications-list');
  return createElement(
    'div',
    { className: 'flex w-full flex-col gap-2' },
    createElement(
      'p',
      { className: 'm-0 text-caption text-text-muted', 'data-sample': 'caption' },
      'MessagesProvider supplies the catalogue. This consumer reads notifications-list.title with useTranslator and renders the value it gets.',
    ),
    createElement('p', { className: 'm-0 text-body font-medium text-text-body', 'data-sample': 'message' }, t('title')),
  );
};

export const storyArgs: Record<string, Record<string, unknown>> = {
  default: { locale: 'en-US', children: createElement(StoryConsumer) },
};

/** No part of this component is optional: `root` is declared `one`, so there is no with/without pair. */
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    locale: 'en-US',
    messages: {
      'en-US': {
        'notifications-list': {
          markAllRead: 'Mark every single notification in this list as read, and close the panel afterwards',
        },
      },
    },
    children: createElement(Sample),
  },
};
