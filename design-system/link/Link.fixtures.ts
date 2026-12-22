/** Story data for Link; the story generator reads these exports. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  // External draws the icon and external-hint; Geometry measures the icon.
  default: { href: 'https://plane.example.com/acme/website-redesign/cycles/12', variant: 'external', children: 'Open Cycle 12 — Sprint 4' },
  // active is pointer-held with no prop driver; its play drives the story.
  active: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  inline: { with: { inline: true }, without: { inline: false } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    children: 'Open the quarterly report — a label long enough to push a stand-alone link past a phone width',
  },
  emoji: { children: '📄 Open the quarterly report' },
  diacritics: { children: 'Abrir o relatório — ação' },
  rtl: { children: 'افتح التقرير' },
};
