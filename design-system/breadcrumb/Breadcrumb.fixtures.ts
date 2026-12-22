/**
 * Story data for Breadcrumb; the generated stories read these exports and nothing else.
 */
import type { BreadcrumbItem } from '../types';

/** Five levels: long enough that the collapsed frame has something to collapse, which is the frame's point. */
export const PATH: BreadcrumbItem[] = [
  { label: 'Home', href: '/', icon: 'house' },
  { label: 'Website Redesign', href: '/projects/website-redesign' },
  { label: 'Issues', href: '/projects/website-redesign/issues' },
  { label: 'PLANE-142', href: '/projects/website-redesign/issues/PLANE-142' },
  // The last crumb carries aria-current and needs no link.
  { label: 'Fix login redirect' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { items: PATH, separator: '/', variant: 'default', loading: false },
  // `current` is the whole path: one crumb carrying aria-current.
  current: { items: [PATH[PATH.length - 1]] },
  // `loading` shows the stable skeleton and marks the nav busy.
  loading: { loading: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  skeleton: { with: { loading: true }, without: { loading: false } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  empty: { items: [] },
  one: { items: [PATH[0]] },
  many: { items: [...PATH, { label: 'Mobile App' }, { label: 'Cycle 12 — Sprint 4' }, { label: 'Payments' }, { label: 'Add dark mode toggle' }] },
  'long-text': { items: [...PATH.slice(0, 4), { label: 'Fix login redirect when the session expires after a workspace switch' }] },
  emoji: { items: [{ ...PATH[0], label: '🏠 Home' }, PATH[2], PATH[4]] },
  diacritics: { items: [{ ...PATH[0], label: 'Início' }, { ...PATH[1], label: 'Projetos Atrasados' }, { label: 'Tarefas não concluídas' }] },
  rtl: { items: [{ ...PATH[0], label: 'الرئيسية' }, PATH[2], { label: 'إصلاح إعادة توجيه تسجيل الدخول' }] },
};
