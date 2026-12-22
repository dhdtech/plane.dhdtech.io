/** Story data for InlineAlert; the generated stories read these exports only. */

/** Real copy: a form-level error, which is what this component exists for. */
export const TITLE = 'Could not save work item';
export const DESCRIPTION = 'The work item PLANE-142 was not saved because your session expired. Sign in again and submit the change.';

/** Every activation a play causes lands here, so the declared events are observed rather than assumed. */
export const actions: string[] = [];
export const dismissals: string[] = [];

export const stateArgs: Record<string, Record<string, unknown>> = {
  // The resting frame: the urgent tone, no controls, because neither was supplied.
  default: { tone: 'error', title: TITLE, description: DESCRIPTION },
  // Both controls on: the frame the parts and the two events are read from.
  open: {
    tone: 'warning',
    title: TITLE,
    description: DESCRIPTION,
    dismissible: true,
    action: () => actions.push('action'),
  },
  // `closed` has no prop driver, so its args carry only what the gesture needs.
  closed: {
    dismissible: true,
    action: () => actions.push('action'),
    onDismiss: () => dismissals.push('dismiss'),
  },
};

/** `close` and `trigger` are the two parts an argument turns on. */
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  close: { with: { dismissible: true }, without: { dismissible: false } },
  trigger: { with: { action: () => actions.push('action') }, without: {} },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    tone: 'info',
    title: 'Your session ended because the tenant was switched in another tab',
    description:
      'Sign in again to continue where you left off. Nothing you had already saved was lost, and the draft you were editing is kept until you close this browser tab.',
  },
  emoji: { tone: 'success', title: '✅ Saved', description: 'Everything is up to date 🎉' },
  diacritics: { tone: 'warning', title: 'Ação necessária', description: 'Confirme o endereço para continuar.' },
  rtl: { tone: 'error', title: 'تعذر حفظ التغييرات', description: 'تحقق من الاتصال ثم أعد المحاولة.' },
};
