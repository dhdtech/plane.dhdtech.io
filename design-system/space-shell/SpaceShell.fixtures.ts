/** Story data for SpaceShell; the generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    projectName: 'Website Redesign',
    logoUrl: null,
    ownerName: 'Ada Lovelace',
    ownerAvatar: null,
    embedded: false,
    notFound: false,
    homeHref: '/',
    poweredBy: 'Space',
    poweredByHref: 'https://example.com',
    controls: 'View and filter controls',
    children: 'Public board content',
  },
  loading: { loading: true },
  error: { error: 'Unable to load this public board.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  avatar: {
    with: { ownerName: 'Ada Lovelace', embedded: false },
    without: { ownerName: null, embedded: false },
  },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
