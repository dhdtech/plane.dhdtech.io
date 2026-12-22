/**
 * Story data for EmptyState; the generated stories read these exports and nothing else. The icon
 * names a glyph from the pack vocabulary (kebab), e.g. 'folder', as real call sites pass it.
 */

/** The contract's own effect, made observable from a play: "its activation calls action". */
export const activations: Array<unknown[]> = [];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    icon: 'folder',
    title: 'No projects yet',
    description: 'Create your first project to start tracking its work.',
    action: (...args: unknown[]) => {
      activations.push(args);
    },
    actionLabel: 'Create project',
  },
  // empty is the component's own state, with no prop driver; the play tells it.
  'empty': {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  action: {
    with: { action: () => {}, actionLabel: 'Create project' },
    without: {},
  },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    icon: 'folder',
    title: 'Nenhum projeto ainda — e este título é longo o bastante para ocupar três linhas na largura de um telefone',
    description:
      'Crie o seu primeiro projeto para começar a acompanhar o trabalho. Esta descrição é longa de propósito.',
    action: () => {},
    actionLabel: 'Criar projeto agora e começar a acompanhar todo o trabalho da equipe',
  },
  emoji: { icon: 'folder', title: '🗂️ No projects yet', description: '✨ Start one.', action: () => {}, actionLabel: '➕ Create' },
  diacritics: { icon: 'folder', title: 'Aucun projet — ação', description: 'Créez le premier projet.', action: () => {}, actionLabel: 'Créer un projet' },
  rtl: { icon: 'folder', title: 'لا توجد مشاريع بعد', description: 'أنشئ مشروعك الأول.', action: () => {}, actionLabel: 'إنشاء مشروع' },
};
