/** Story data for FormField; the generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Work item title',
    helper: 'Shown on the work item and in search results',
    controlId: 'work-item-title',
    children: 'Fix login redirect',
  },
  disabled: { disabled: true },
  invalid: { invalid: true },
  error: { error: 'A work item with this title already exists' },
  success: { success: 'Saved!' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'A very long field label that must stay readable', helper: 'A long helper sentence that wraps between words.' },
  emoji: { label: '✅ Title', helper: 'Ready' },
  diacritics: { label: 'Título da tarefa', helper: 'Conforme o documento' },
  rtl: { label: 'عنوان المهمة', helper: 'يظهر في نتائج البحث' },
};
