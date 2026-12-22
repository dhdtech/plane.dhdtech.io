/** Story data for SpacePeek; the generated stories read these exports only. */
const baseItem = {
  id: 'wi-1',
  identifier: 'WEB-42',
  title: 'Fix login redirect',
  description: 'Redirect visitors back to the public board after they sign in.',
  properties: [
    { id: 'state', label: 'State', value: 'In progress' },
    { id: 'priority', label: 'Priority', value: 'High' },
  ],
  reactions: [
    { id: 'thumbs-up', label: 'Thumbs up', count: 3, selected: false },
    { id: 'heart', label: 'Heart', count: 1, selected: true },
  ],
  votes: 7,
  voted: false,
  shareLink: '/space/website/issue/wi-1',
  comments: [
    { id: 'c1', author: 'Ada Lovelace', body: 'Looks good to me.', createdAt: '2026-01-02T10:00:00Z' },
  ],
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    open: true,
    mode: 'side',
    item: baseItem,
    signedIn: false,
    embedded: false,
    draft: 'Thanks for the update!',
  },
  open: {
    open: true,
    mode: 'modal',
    item: { ...baseItem, id: 'wi-2', identifier: 'WEB-43', title: 'Choose a modal peek' },
  },
  closed: { open: false },
  loading: { loading: true },
  error: { error: 'Could not load this work item.' },
  saving: { saving: true, signedIn: true, draft: 'Looks good to me.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
