/** Story data for Dialog; the generated stories read these exports only. */
import { createElement as h, type ReactNode } from 'react';
import type { DialogProps } from './Dialog';

/**
 * Short rows, one line each: the body's declared text carrier is `whole` (contract.json, dialog.parts).
 * @param items - Row labels rendered as list items.
 * @returns A list element carrying the rows.
 */
const rows = (items: string[]): ReactNode =>
  h(
    'ul',
    { className: 'flex flex-col gap-1' },
    items.map((text) => h('li', { key: text }, text)),
  );

const INVITE = ['Ada Lovelace — Admin', 'Grace Hopper — Member', 'Alan Turing — Guest'];
const MOVE = ['Website Redesign', 'Mobile App', 'Q4 Roadmap'];
const SENDING = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing'];
const PLAN = ['Free — 3 projects', 'Starter — 25 projects', 'Pro — unlimited projects', 'Enterprise — talk to us'];
const SETTINGS = ['Notifications', 'Two-factor authentication', 'Connected apps'];

/**
 * One frame per state, and no two frames render the same DOM (PF-3 L6): the title, the trigger's label and
 * the state the root carries are what tell them apart. `default` is the open frame the L4 overlay probe
 * opens from, so it carries the trigger that probe acts on.
 */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { open: true, trigger: 'Open dialog', title: 'Invite teammates', content: rows(INVITE) },
  'open': { open: true, title: 'Move to another project', size: 'lg', content: rows(MOVE) },
  'closed': { open: false, trigger: 'Reopen dialog', title: 'Invite teammates' },
  'loading': { open: true, title: 'Sending invitations', loading: true, content: rows(SENDING) },
  // sheet has no prop driver: the viewport-form play resizes to the phone.
  'sheet': { open: true, trigger: 'Choose a plan', title: 'Choose a plan', size: 'sm', content: rows(PLAN) },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // Closed so the trigger is the opener and the modal lock does not disable it.
  'trigger': {
    with: { open: false, trigger: 'Open settings', title: 'Account settings', content: rows(SETTINGS) },
    without: { open: true, trigger: null, title: 'Account settings', content: rows(SETTINGS) },
  },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {
};
/**
 * The frames the generated set cannot carry: the confirm variant (role=alertdialog, focus on the confirm
 * control) and the danger tone the contract singles out. Read by dialog/Dialog.more.stories.tsx.
 */
export const confirmArgs: Record<string, Partial<DialogProps>> = {
  confirm: { open: true, variant: 'confirm', title: 'Discard work item?', content: rows(['Your unsaved work item changes will be lost.']) },
  danger: {
    open: true,
    variant: 'confirm',
    tone: 'danger',
    title: 'Delete workspace?',
    content: rows(['Every project and member in this workspace is removed.']),
  },
};
/** The custom-footer branch: a supplied `footer` replaces the built-in cancel/confirm pair. */
export const footerArgs: Partial<DialogProps> = {
  open: true,
  title: 'Move to another project',
  content: rows(MOVE),
  footer: h(
    'button',
    { type: 'button', 'data-testid': 'custom-footer', className: 'rounded-md border-[length:var(--border-width-hairline)] border-border-strong px-4 py-2' },
    'Continue',
  ),
};
export const stressArgs: Record<string, Record<string, unknown>> = {
  title: {
    'long-text':
      'Invite every teammate from the Platform engineering, Data insights and Customer operations groups to the shared workspace before the quarterly review',
    emoji: 'Invite the team 🚀 today ✅',
    diacritics: 'Convidar a equipe — Ação, Añadir, Übermäßig',
    rtl: 'دعوة الفريق إلى مساحة العمل',
  },
};
