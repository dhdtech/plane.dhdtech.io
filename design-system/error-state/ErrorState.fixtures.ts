/** Story data for ErrorState; the generated stories read these exports and nothing else. */

/** `payload: void` -- the handler is called with NO arguments, so what a play asserts is that it was
 *  called at all and with an empty argument list. */
export const retries: Array<unknown[]> = [];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    icon: 'triangle-alert',
    message: 'The work item could not be loaded. The request timed out.',
    onRetry: (...args: unknown[]) => {
      retries.push(args);
    },
  },
  // `error` is what the component IS and carries no prop driver; its play tells it.
  'error': {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  icon: { with: { icon: 'triangle-alert' }, without: {} },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    icon: 'triangle-alert',
    message:
      'A requisição falhou ao carregar o relatório: a conexão foi encerrada antes de o servidor responder, e nada foi gravado.',
    onRetry: () => {},
  },
  emoji: { icon: 'triangle-alert', message: '⚠️ Something went wrong.', onRetry: () => {} },
  diacritics: { icon: 'triangle-alert', message: 'A requisição falhou — nenhum dado foi gravado.', onRetry: () => {} },
  rtl: { icon: 'triangle-alert', message: 'تعذّر تحميل التقرير.', onRetry: () => {} },
};
