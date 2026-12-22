/** Story data for Label; the generated stories read these exports and nothing else. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  // required defaults true; textCase stays at its default 'preserve' here.
  default: {
    children: 'E-mail',
    htmlFor: 'newsletter-email',
    required: true,
    textCase: 'preserve',
    // The resting frame proves marker defaults to the catalogue word.
    marker: 'word',
  },
};

// Every non-bare frame carries label and indicator; bare lives in .more stories.
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

// Label's only prop is `required` (boolean), which declares no stress kind.
export const stressArgs: Record<string, Record<string, unknown>> = {};
