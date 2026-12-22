/**
 * Story data for OrgChart, consumed by the generated stories.
 */
import { createElement } from 'react';
import { Building2, UserRound } from 'lucide-react';
import type { OrgNode } from '../types';

/** Every node names a key of this map; the chart owns no vocabulary of its own. */
const TYPES = {
  person: { label: 'Person', glyph: createElement(UserRound, { 'aria-hidden': true }) },
  unit: { label: 'Unit', glyph: createElement(Building2, { 'aria-hidden': true }) },
};

/** The host's own rows: the panel prints these words and owns no field name of its own. */
const SELECTION = [
  { label: 'Reports', value: '41' },
  { label: 'Based in', value: 'Lisbon' },
];

/**
 * Build one organisation node.
 *
 * @param id - Node identifier.
 * @param name - Person or unit name.
 * @param title - Role or unit title.
 * @param children - Child nodes.
 * @param headcount - Unit headcount, or null for a person.
 * @returns The organisation node fixture.
 */
const person = (
  id: string,
  name: string,
  title: string,
  children: Array<OrgNode> = [],
  headcount: number | null = null,
): OrgNode => ({ id, name, title, type: headcount === null ? 'person' : 'unit', parentId: null, avatar: null, children, headcount });

/** Three levels, two branches, and a unit node that reports a headcount rather than children of its own. */
export const TREE: Array<OrgNode> = [
  person('ceo', 'Ada Okonkwo', 'Chief Executive', [
    person('cto', 'Bruno Sá', 'Chief Technology', [
      person('eng', 'Chidi Nwosu', 'Head of Engineering', [person('platform', 'Dara Lund', 'Platform Lead')], 24),
      person('data', 'Elif Kaya', 'Head of Data', [], 9),
    ]),
    person('cfo', 'Farid Haddad', 'Chief Financial', [person('rev', 'Gita Rao', 'Revenue Operations', [], 6)]),
  ], 41),
];

/** A parent chain that closes on itself: no tidy tree can lay it out, and the chart says so. */
export const CYCLIC: Array<OrgNode> = (() => {
  const lead = person('cycle-lead', 'Hana Sato', 'Lead');
  const vp = person('cycle-vp', 'Ilya Petrov', 'Vice President', [lead]);
  const root = person('cycle-root', 'Jo Mensah', 'Director', [vp]);
  lead.children = [root];
  return [root];
})();

const SUMMARY = 'Reporting lines for the whole company';

const BASE = { types: TYPES, selection: SELECTION, summary: SUMMARY };

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    ...BASE, id: 'org-default', nodes: TREE,
    legend: [
      { label: 'Within capacity', color: 'color.chart.series.1', value: 12 },
      { label: 'Over capacity', color: 'color.chart.series.2', value: 3 },
    ],
  },
  selected: { ...BASE, id: 'org-selected', nodes: TREE, selectedId: 'cto' },
  expanded: { ...BASE, id: 'org-expanded', nodes: TREE, expandedIds: ['ceo', 'cto'] },
  collapsed: { ...BASE, id: 'org-collapsed', nodes: TREE, expandedIds: [] },
  // The chart needs a box to lay out; no box is the loading frame.
  loading: { ...BASE, id: 'org-loading', nodes: TREE, style: { display: 'none' } },
  empty: { ...BASE, id: 'org-empty', nodes: [] },
  error: { ...BASE, id: 'org-error', nodes: CYCLIC },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  empty: { id: 'org-stress-empty', nodes: [], types: TYPES },
  one: { id: 'org-stress-one', nodes: [person('solo', 'Kim Bauer', 'Founder', [], 1)], types: TYPES },
  many: {
    id: 'org-stress-many',
    types: TYPES,
    nodes: [
      person(
        'ceo',
        'Ada Okonkwo',
        'Chief Executive',
        Array.from({ length: 8 }, (_, i) =>
          person(`vp-${i}`, `Vice President ${i + 1}`, 'Vice President', [
            person(`lead-${i}`, `Lead ${i + 1}`, 'Lead', [], 3 + i),
          ]),
        ),
        60,
      ),
    ],
  },
  'long-text': {
    id: 'org-stress-long',
    types: TYPES,
    nodes: [
      person('ceo', 'A name long enough to run past the node box twice over, and then some more', 'Chief Executive Officer of the whole group', [
        person('cto', 'Another name that will not fit in one line either, not even close', 'Chief Technology Officer', [], 12),
      ]),
    ],
  },
  emoji: {
    id: 'org-stress-emoji',
    types: TYPES,
    nodes: [person('ceo', '🚀 Ada Okonkwo', 'Chief Executive', [person('cto', '🎯 Bruno Sá', 'Chief Technology')])],
  },
  diacritics: {
    id: 'org-stress-diacritics',
    types: TYPES,
    nodes: [person('ceo', 'Ana Conceição', 'Diretora-Geral', [person('cto', 'Bruno Sá', 'Diretor de Tecnologia')])],
  },
  rtl: {
    id: 'org-stress-rtl',
    types: TYPES,
    nodes: [person('ceo', 'عالية منصور', 'الرئيس التنفيذي', [person('cto', 'برونو سا', 'مدير التكنولوجيا')])],
  },
};
