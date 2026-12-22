/**
 * Story data for ListItem; the generated stories read these exports and nothing else.
 * The row forks on `avatar` and `action`; declared states drive different frames.
 */

/** A self-contained avatar: a real, decodable image with no network round trip. */
export const AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">' +
      '<rect width="40" height="40" fill="#3f3f46"/>' +
      '<circle cx="20" cy="15" r="7" fill="#e4e4e7"/>' +
      '<path d="M6 40a14 14 0 0 1 28 0z" fill="#e4e4e7"/>' +
      '</svg>',
  );

/**
 * What each activation routed to. The row's own gesture must land on `onActivate` and the trailing
 * action's on `action` -- one recorder, two names, so the plays can tell which one fired and a row
 * that only ever reached its trailing button cannot pass.
 */
export const activations: string[] = [];
/** Record a row activation. */
export const row = (): void => {
  activations.push('row');
};
/** Record a trailing action activation. */
export const action = (): void => {
  activations.push('action');
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    avatar: AVATAR,
    title: 'Ada Lovelace',
    subtitle: 'Website Redesign · London',
    action,
    onActivate: row,
  },
  'selected': { selected: true },
  'active': { active: true },
  'disabled': { disabled: true },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
};
export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** `title` and `subtitle` declare stress: long text, emoji, diacritics and RTL all reach the two lines. */
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { title: 'A considerably longer title that must give way to the trailing action before it wraps' },
  'emoji': { title: '✅ Review the pull request' },
  'diacritics': { title: 'Ação Çedilha Öztürk' },
  'rtl': { title: 'محمد عبد الرحمن' },
  'long-subtitle': { subtitle: 'A considerably longer subtitle that must give way to the trailing action' },
  'emoji-subtitle': { subtitle: '🚀 Ships on Friday' },
  'diacritics-subtitle': { subtitle: 'Engenharia · São Paulo' },
  'rtl-subtitle': { subtitle: 'الهندسة · الرياض' },
};
