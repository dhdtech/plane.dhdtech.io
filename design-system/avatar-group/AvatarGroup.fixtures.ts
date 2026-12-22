/** Story data for AvatarGroup; the generated stories read these exports only. */
import { fn } from 'storybook/test';
import type { Avatar } from '../types';

const INK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%232f5aa8'/%3E%3C/svg%3E";
const CLAY = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23c2410c'/%3E%3C/svg%3E";

/** Both sides of the `src` fork are live: two members carry an image, the rest fall to their initials, so
 *  a fixture that satisfies one branch does not delete the other. Seven entries is more than every cap,
 *  so the `+N` overflow item is in the default frame too. */
const TEAM: Avatar[] = [
  { src: INK, name: 'Ada Lovelace', status: 'online' },
  { src: CLAY, name: 'Grace Hopper', status: null },
  { src: null, name: 'Alan Turing', status: 'away' },
  { src: null, name: 'Katherine Johnson', status: null },
  { src: null, name: 'Margaret Hamilton', status: 'busy' },
  { src: null, name: 'Donald Knuth', status: null },
  { src: null, name: 'Barbara Liskov', status: 'offline' },
];

/** The declared `onOverflowClick` event, so a play can prove the `+N` emits it on activation. */
export const onOverflowClick = fn();

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { avatars: TEAM, 'aria-label': 'Project team' },
};
/** The declared `max` effect: on seven avatars, three render and the `+N` reads `+4`. */
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  max: {
    with: { avatars: TEAM, max: 3, 'aria-label': 'Project team' },
    without: { avatars: TEAM, max: null, 'aria-label': 'Project team' },
  },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** `avatars` declares stress: an empty list, one, many, and the four text scripts. */
export const stressArgs: Record<string, Record<string, unknown>> = {
  'empty': { avatars: [] as Avatar[] },
  'one': { avatars: [TEAM[0] as Avatar] },
  'many': { avatars: Array.from({ length: 24 }, (_, i) => ({ src: null, name: `Member ${i + 1}`, status: null })) },
  'long-text': {
    avatars: Array.from({ length: 4 }, (_, i) => ({
      src: null,
      name: `Alexandrina Victoria von Wettin und Sachsen-Coburg-Gotha ${i + 1}`,
      status: null,
    })),
  },
  'emoji': {
    avatars: Array.from({ length: 4 }, (_, i) => ({ src: null, name: `🧑🏽‍🚀 Astronaut ${i + 1}`, status: null })),
  },
  'diacritics': {
    avatars: Array.from({ length: 4 }, (_, i) => ({ src: null, name: `José Çedilha Öztürk ${i + 1}`, status: null })),
  },
  'rtl': {
    avatars: Array.from({ length: 4 }, (_, i) => ({ src: null, name: `محمد عبد الرحمن ${i + 1}`, status: null })),
  },
};

export { TEAM };

/** PRIM-05 configurable overlap spacing sample keeping +N overflow. */
export const overlapArgs: Record<string, Record<string, unknown>> = {
  wide: { avatars: TEAM, max: 3, overlapSpacing: 16, 'aria-label': 'Project team' },
  tight: { avatars: TEAM, max: 3, overlapSpacing: 4, 'aria-label': 'Project team' },
};
