/**
 * Extra MessagesProvider stories for provider effects the generated file cannot carry:
 * consumed message, overrides, locale changes and a catalogue value reaching a component.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { expect } from 'storybook/test';
import { MessagesProvider, TenantSwitcher } from '../index';
import { defaultMessage, useTranslator } from '../messages';
import { useLocale } from './context';
import type { TenantScope } from '../types';

/** A non-production scope: the marker's absence is production's own signal, so staging draws one. */
const STAGING: TenantScope = { id: 'acme-staging', name: 'Acme Industries — Staging', environment: 'staging', riskState: 'normal' };

const meta = {
  title: 'Foundations/MessagesProvider',
  component: MessagesProvider,
  parameters: { layout: 'padded', ds: { id: 'messages-provider' } },
};
export default meta;

/**
 * Poll until the reader returns text containing the wanted value.
 *
 * @param read - Function reading the current text.
 * @param want - Substring to wait for.
 * @returns A promise that resolves once the text matches.
 */
const untilText = async (read: () => string | null | undefined, want: string) => {
  for (let i = 0; i < 150; i += 1) {
    if ((read() ?? '').includes(want)) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

/**
 * Render a caption describing the story frame.
 *
 * @param props - Caption props including children.
 * @returns The caption element.
 */
const Caption = ({ children }: { children: ReactNode }) => (
  <p className="m-0 text-caption text-text-muted">{children}</p>
);

/**
 * Render one side of a before/after pair with caption, source and value.
 *
 * @param props - Panel props: title, source, sample and children.
 * @returns The panel element.
 */
const Panel = ({ title, source, sample, children }: { title: string; source: string; sample: string; children: ReactNode }) => (
  <section className="flex min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-3">
    <p className="m-0 text-caption font-semibold text-text-body">{title}</p>
    <p className="m-0 text-caption text-text-muted" data-sample={`${sample}-source`}>{source}</p>
    <div className="text-body text-text-body" data-sample={sample}>{children}</div>
  </section>
);

/**
 * Render a component consuming a message from the provider.
 *
 * @returns The message probe element.
 */
const MessageProbe = () => {
  const t = useTranslator('notifications-list');
  return <>{t('title')}</>;
};

/**
 * Render base and overridden messages side by side.
 *
 * @returns The overrides demo element.
 */
const OverridesDemo = () => (
  <div className="flex w-full max-w-3xl flex-col gap-3">
    <Caption>
      The catalogue starts from the English defaults. The messages prop overrides the keys it names and
      leaves every other key at its default.
    </Caption>
    <div className="grid gap-3 sm:grid-cols-2">
      <Panel
        title="Before — no messages prop"
        source="notifications-list.title from messages.defaults.ts"
        sample="base"
      >
        <MessagesProvider locale="en-US">
          <MessageProbe />
        </MessagesProvider>
      </Panel>
      <Panel
        title="After — overridden by the messages prop"
        source="messages['en-US']['notifications-list'].title = 'Inbox activity'"
        sample="override"
      >
        <MessageProbe />
      </Panel>
    </div>
  </div>
);

/**
 * Render the message before and after a same-window ui:locale write.
 *
 * @returns The locale demo element.
 */
const LocaleDemo = () => {
  const locale = useLocale();
  const t = useTranslator('notifications-list');
  const current = t('title');
  const [history, setHistory] = useState<Array<{ locale: string; text: string }>>([]);
  const last = useRef({ locale, text: current });
  useEffect(() => {
    if (last.current.locale === locale) {
      last.current.text = current;
      return;
    }
    const previous = last.current;
    last.current = { locale, text: current };
    setHistory((items) => [...items, previous]);
  }, [locale, current]);
  const before = history.length > 0 ? history[history.length - 1] : null;
  return (
    <div className="flex w-full max-w-3xl flex-col gap-3">
      <Caption>
        No locale prop: the provider resolves ui:locale at mount and re-resolves when the locale changes.
      </Caption>
      <div className="grid gap-3 sm:grid-cols-2">
        <Panel title="Before the change" source="the catalogue value the provider held before" sample="before">
          {before ? `${before.locale} — ${before.text}` : 'waiting for the first locale change'}
        </Panel>
        <Panel title="After the change — live" source="the catalogue value the provider resolves now" sample="after">
          {`${locale} — ${current}`}
        </Panel>
      </div>
    </div>
  );
};

/**
 * Render a catalogue value reaching a shipped component beside the default.
 *
 * @returns The catalogue demo element.
 */
const CatalogueDemo = () => {
  const t = useTranslator('tenant-switcher');
  return (
    <div className="flex w-full max-w-3xl flex-col gap-3">
      <Caption>
        TenantSwitcher draws its marker word from tenant-switcher.staging through the provider. The
        messages prop replaces that word; the key beside it is the source.
      </Caption>
      <div className="flex flex-wrap items-center gap-4 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-caption text-text-muted">English default</span>
          <span className="text-body font-medium text-text-body" data-sample="default-word">{defaultMessage('tenant-switcher', 'staging')}</span>
        </div>
        <span aria-hidden="true" className="text-text-muted">→</span>
        <div className="flex flex-col gap-0.5">
          <span className="text-caption text-text-muted">catalogue override</span>
          <span className="text-body font-medium text-text-body" data-sample="override-word">{t('staging')}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-caption text-text-muted">source</span>
          <span className="text-caption text-text-muted" data-sample="source">messages['en-US']['tenant-switcher'].staging</span>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-caption text-text-muted">The shipped component, drawing the override:</span>
        <TenantSwitcher id="switcher-msg" scope={STAGING} scopes={[STAGING]} />
      </div>
    </div>
  );
};

export const Overrides = {
  args: {
    locale: 'en-US',
    messages: { 'en-US': { 'notifications-list': { title: 'Inbox activity' } } },
    children: <OverridesDemo />,
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const base = canvasElement.querySelector('[data-sample="base"]')?.textContent;
    const override = canvasElement.querySelector('[data-sample="override"]')?.textContent;
    const source = canvasElement.querySelector('[data-sample="override-source"]')?.textContent;
    await expect(base, 'the base message is the English default').toBe('Notifications');
    await expect(override, 'the messages prop replaces the message').toBe('Inbox activity');
    await expect(source, 'the override source is named on screen').toContain("messages['en-US']");
    // Both sides go through a MessagesProvider: the story's own and the nested base.
    await expect(canvasElement.querySelectorAll('[data-ui="messages-provider"]').length, 'both sides are providers').toBe(2);
  },
};

export const LocaleChange = {
  args: {
    messages: { 'pt-BR': { 'notifications-list': { title: 'Notificações' } } },
    children: <LocaleDemo />,
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const before = canvasElement.querySelector('[data-sample="before"]');
    const after = canvasElement.querySelector('[data-sample="after"]');
    const prior = window.localStorage.getItem('ui:locale');
    const select = (next: string) => {
      window.localStorage.setItem('ui:locale', next);
      window.dispatchEvent(new Event('ui:locale-change'));
    };
    try {
      select('en-US');
      await untilText(() => after?.textContent, 'Notifications');
      await expect(after?.textContent, 'the provider renders the English default at en-US').toContain('Notifications');
      select('pt-BR');
      await untilText(() => after?.textContent, 'Notificações');
      await expect(after?.textContent, 'a locale change after mount reaches the provider').toContain('Notificações');
      await expect(after?.textContent, 'the resolved locale is stated on the consumer').toContain('pt-BR');
      await untilText(() => before?.textContent, 'en-US');
      await expect(before?.textContent, 'the value before the change is kept on screen').toContain('Notifications');
      await expect(before?.textContent, 'the locale before the change is kept on screen').toContain('en-US');
    } finally {
      // Stored preference is shared state; restore the key for later stories.
      if (prior === null) window.localStorage.removeItem('ui:locale');
      else window.localStorage.setItem('ui:locale', prior);
    }
  },
};

export const CatalogueReachesComponent = {
  args: {
    locale: 'en-US',
    messages: { 'en-US': { 'tenant-switcher': { staging: 'PRE-RELEASE' } } },
    children: <CatalogueDemo />,
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const marker = canvasElement.querySelector('[data-part="state"]');
    await expect(marker?.textContent, 'the catalogue override reaches the shipped component').toBe('PRE-RELEASE');
    await expect(marker?.textContent, 'the English default is replaced, not duplicated').not.toBe('STAGING');
    await expect(canvasElement.querySelector('[data-sample="override-word"]')?.textContent, 'the consumer reads the override').toBe('PRE-RELEASE');
    await expect(canvasElement.querySelector('[data-sample="default-word"]')?.textContent, 'the English default is named beside it').toBe('STAGING');
    await expect(canvasElement.querySelector('[data-sample="source"]')?.textContent, 'the key is named on screen').toContain('tenant-switcher');
  },
};
