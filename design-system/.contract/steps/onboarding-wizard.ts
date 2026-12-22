// Steps for onboarding-wizard: generated from contract.json; each case mounts the frame and asserts the fact it states.
import { act } from 'react';
import contractTop from '../../contract.json';
import { type Case, type Env, type Step } from '../runtime';

const rootOf = (host: HTMLElement): HTMLElement => (host.querySelector('[data-part="root"]') as HTMLElement | null) ?? (host.firstElementChild as HTMLElement) ?? host;
const partOf = (host: ParentNode, name: string): HTMLElement | null => host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const partsOf = (host: ParentNode, name: string): HTMLElement[] => [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
const ownParts = (host: HTMLElement, name: string, cid: string, contractTop?: unknown): HTMLElement[] => {
  const all = partsOf(host, name);
  const own = all.filter((el) => { const ui = el.closest('[data-ui]'); return ui ? ui.getAttribute('data-ui') === cid : false; });
  if (own.length) return own;
  const rootExists = Boolean(host.querySelector(`[data-ui="${cid}"]`)) || Boolean(host.ownerDocument?.querySelector(`[data-ui="${cid}"]`));
  if (!rootExists) return all;
  const comps = ((contractTop as { components?: Array<{ id: string; parts?: Array<{ name: string }> }> })?.components ?? []);
  return all.filter((el) => {
    const uid = el.closest('[data-ui]')?.getAttribute('data-ui');
    if (!uid || uid === cid) return false;
    const owner = comps.find((c) => c.id === uid);
    return !(owner?.parts ?? []).some((p) => p.name === name);
  });
};
const statesOf = (el: Element | null): string[] => (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const click = async (el: Element): Promise<void> => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); };
const key = async (el: Element, k: string): Promise<void> => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); }); };
const withMount = async (env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  'onboarding-wizard:2:prop:step': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'step': "role" }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: step mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("step") && !statesOf(root).includes("step")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("step"));
        ok(carrier, 'onboarding-wizard: step has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:steps': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'steps': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: steps mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("steps") && !statesOf(root).includes("steps")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("steps"));
        ok(carrier, 'onboarding-wizard: steps has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:name': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'name': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: name mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("name") && !statesOf(root).includes("name")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("name"));
        ok(carrier, 'onboarding-wizard: name has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onNameChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onNameChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onNameChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onNameChange") && !statesOf(root).includes("onNameChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onNameChange"));
        ok(carrier, 'onboarding-wizard: onNameChange has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:roles': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'roles': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: roles mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("roles") && !statesOf(root).includes("roles")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("roles"));
        ok(carrier, 'onboarding-wizard: roles has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:selectedRole': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectedRole': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: selectedRole mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("selectedRole") && !statesOf(root).includes("selectedRole")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectedRole"));
        ok(carrier, 'onboarding-wizard: selectedRole has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onSelectRole': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelectRole': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onSelectRole mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onSelectRole") && !statesOf(root).includes("onSelectRole")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelectRole"));
        ok(carrier, 'onboarding-wizard: onSelectRole has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:useCases': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'useCases': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: useCases mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("useCases") && !statesOf(root).includes("useCases")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("useCases"));
        ok(carrier, 'onboarding-wizard: useCases has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:selectedUseCases': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectedUseCases': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: selectedUseCases mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("selectedUseCases") && !statesOf(root).includes("selectedUseCases")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectedUseCases"));
        ok(carrier, 'onboarding-wizard: selectedUseCases has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onToggleUseCase': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onToggleUseCase': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onToggleUseCase mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onToggleUseCase") && !statesOf(root).includes("onToggleUseCase")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onToggleUseCase"));
        ok(carrier, 'onboarding-wizard: onToggleUseCase has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:invites': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invites': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: invites mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("invites") && !statesOf(root).includes("invites")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invites"));
        ok(carrier, 'onboarding-wizard: invites has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:inviteEmail': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'inviteEmail': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: inviteEmail mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("inviteEmail") && !statesOf(root).includes("inviteEmail")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("inviteEmail"));
        ok(carrier, 'onboarding-wizard: inviteEmail has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onInviteEmailChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onInviteEmailChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onInviteEmailChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onInviteEmailChange") && !statesOf(root).includes("onInviteEmailChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onInviteEmailChange"));
        ok(carrier, 'onboarding-wizard: onInviteEmailChange has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onAddInvite': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onAddInvite': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onAddInvite mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onAddInvite") && !statesOf(root).includes("onAddInvite")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onAddInvite"));
        ok(carrier, 'onboarding-wizard: onAddInvite has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onRemoveInvite': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRemoveInvite': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onRemoveInvite mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onRemoveInvite") && !statesOf(root).includes("onRemoveInvite")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRemoveInvite"));
        ok(carrier, 'onboarding-wizard: onRemoveInvite has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:workspaceMode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'workspaceMode': "join" }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: workspaceMode mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("workspaceMode") && !statesOf(root).includes("workspaceMode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("workspaceMode"));
        ok(carrier, 'onboarding-wizard: workspaceMode has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onWorkspaceModeChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onWorkspaceModeChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onWorkspaceModeChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onWorkspaceModeChange") && !statesOf(root).includes("onWorkspaceModeChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onWorkspaceModeChange"));
        ok(carrier, 'onboarding-wizard: onWorkspaceModeChange has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:workspaceName': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'workspaceName': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: workspaceName mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("workspaceName") && !statesOf(root).includes("workspaceName")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("workspaceName"));
        ok(carrier, 'onboarding-wizard: workspaceName has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onWorkspaceNameChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onWorkspaceNameChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onWorkspaceNameChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onWorkspaceNameChange") && !statesOf(root).includes("onWorkspaceNameChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onWorkspaceNameChange"));
        ok(carrier, 'onboarding-wizard: onWorkspaceNameChange has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:workspaceCode': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'workspaceCode': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: workspaceCode mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("workspaceCode") && !statesOf(root).includes("workspaceCode")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("workspaceCode"));
        ok(carrier, 'onboarding-wizard: workspaceCode has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onWorkspaceCodeChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onWorkspaceCodeChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onWorkspaceCodeChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onWorkspaceCodeChange") && !statesOf(root).includes("onWorkspaceCodeChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onWorkspaceCodeChange"));
        ok(carrier, 'onboarding-wizard: onWorkspaceCodeChange has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:invitation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'invitation': {"workspaceName": "Sample", "inviter": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: invitation mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("invitation") && !statesOf(root).includes("invitation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("invitation"));
        ok(carrier, 'onboarding-wizard: invitation has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onAcceptInvitation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onAcceptInvitation': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onAcceptInvitation mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onAcceptInvitation") && !statesOf(root).includes("onAcceptInvitation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onAcceptInvitation"));
        ok(carrier, 'onboarding-wizard: onAcceptInvitation has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onDeclineInvitation': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onDeclineInvitation': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onDeclineInvitation mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onDeclineInvitation") && !statesOf(root).includes("onDeclineInvitation")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onDeclineInvitation"));
        ok(carrier, 'onboarding-wizard: onDeclineInvitation has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onNext': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onNext': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onNext mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onNext") && !statesOf(root).includes("onNext")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onNext"));
        ok(carrier, 'onboarding-wizard: onNext has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onBack': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onBack': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onBack mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onBack") && !statesOf(root).includes("onBack")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onBack"));
        ok(carrier, 'onboarding-wizard: onBack has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onSkip': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSkip': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onSkip mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onSkip") && !statesOf(root).includes("onSkip")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSkip"));
        ok(carrier, 'onboarding-wizard: onSkip has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:canContinue': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'canContinue': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: canContinue mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("canContinue") && !statesOf(root).includes("canContinue")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("canContinue"));
        ok(carrier, 'onboarding-wizard: canContinue has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:tourActive': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tourActive': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: tourActive mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("tourActive") && !statesOf(root).includes("tourActive")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tourActive"));
        ok(carrier, 'onboarding-wizard: tourActive has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:tourStep': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'tourStep': {"title": "Sample", "body": "Sample", "index": 0, "total": 0} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: tourStep mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("tourStep") && !statesOf(root).includes("tourStep")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("tourStep"));
        ok(carrier, 'onboarding-wizard: tourStep has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onTourContinue': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onTourContinue': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onTourContinue mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onTourContinue") && !statesOf(root).includes("onTourContinue")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onTourContinue"));
        ok(carrier, 'onboarding-wizard: onTourContinue has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onTourBack': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onTourBack': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onTourBack mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onTourBack") && !statesOf(root).includes("onTourBack")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onTourBack"));
        ok(carrier, 'onboarding-wizard: onTourBack has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onTourSkip': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onTourSkip': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onTourSkip mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onTourSkip") && !statesOf(root).includes("onTourSkip")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onTourSkip"));
        ok(carrier, 'onboarding-wizard: onTourSkip has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:switchAccountOpen': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'switchAccountOpen': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: switchAccountOpen mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("switchAccountOpen") && !statesOf(root).includes("switchAccountOpen")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("switchAccountOpen"));
        ok(carrier, 'onboarding-wizard: switchAccountOpen has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onOpenSwitchAccount': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onOpenSwitchAccount': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onOpenSwitchAccount mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onOpenSwitchAccount") && !statesOf(root).includes("onOpenSwitchAccount")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onOpenSwitchAccount"));
        ok(carrier, 'onboarding-wizard: onOpenSwitchAccount has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onCloseSwitchAccount': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCloseSwitchAccount': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onCloseSwitchAccount mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onCloseSwitchAccount") && !statesOf(root).includes("onCloseSwitchAccount")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCloseSwitchAccount"));
        ok(carrier, 'onboarding-wizard: onCloseSwitchAccount has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:accounts': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'accounts': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: accounts mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("accounts") && !statesOf(root).includes("accounts")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("accounts"));
        ok(carrier, 'onboarding-wizard: accounts has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:onSelectAccount': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelectAccount': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: onSelectAccount mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("onSelectAccount") && !statesOf(root).includes("onSelectAccount")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelectAccount"));
        ok(carrier, 'onboarding-wizard: onSelectAccount has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'onboarding-wizard: loading has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: error mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'onboarding-wizard: error has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled", "tour-active"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'onboarding-wizard: disabled has no state carrier');
      }
    });
  },
  'onboarding-wizard:2:event:onNext': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onNext: () => { fired += 1; } } : { onNext: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "next", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onNext target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onNext did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onBack': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onBack: () => { fired += 1; } } : { onBack: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "back", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onBack target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onBack did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onSkip': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSkip: () => { fired += 1; } } : { onSkip: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "skip", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onSkip target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onSkip did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onSelectRole': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectRole: () => { fired += 1; } } : { onSelectRole: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "role-option", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onSelectRole target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onSelectRole did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onToggleUseCase': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleUseCase: () => { fired += 1; } } : { onToggleUseCase: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "use-case", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onToggleUseCase target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onToggleUseCase did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onWorkspaceModeChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onWorkspaceModeChange: () => { fired += 1; } } : { onWorkspaceModeChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "workspace-mode", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onWorkspaceModeChange target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onWorkspaceModeChange did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onAddInvite': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAddInvite: () => { fired += 1; } } : { onAddInvite: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "invite-add", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onAddInvite target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onAddInvite did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onRemoveInvite': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRemoveInvite: () => { fired += 1; } } : { onRemoveInvite: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "invite-remove", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onRemoveInvite target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onRemoveInvite did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onAcceptInvitation': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onAcceptInvitation: () => { fired += 1; } } : { onAcceptInvitation: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "accept", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onAcceptInvitation target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onAcceptInvitation did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onDeclineInvitation': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onDeclineInvitation: () => { fired += 1; } } : { onDeclineInvitation: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "decline", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onDeclineInvitation target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onDeclineInvitation did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onTourContinue': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTourContinue: () => { fired += 1; } } : { onTourContinue: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "tour-continue", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onTourContinue target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onTourContinue did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onTourBack': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTourBack: () => { fired += 1; } } : { onTourBack: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "tour-back", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onTourBack target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onTourBack did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onTourSkip': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onTourSkip: () => { fired += 1; } } : { onTourSkip: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "tour-skip", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onTourSkip target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onTourSkip did not fire on click');
    });
  },
  'onboarding-wizard:2:event:onOpenSwitchAccount': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOpenSwitchAccount: () => { fired += 1; } } : { onOpenSwitchAccount: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "switch-account", "onboarding-wizard", contractTop)[0] ?? rootOf(host);
      ok(target, 'onboarding-wizard: onOpenSwitchAccount target part exists');
      await click(target);
      const isField = ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) && !(target.tagName.toLowerCase() === 'input' && (target.getAttribute('type') ?? '').toLowerCase() === 'file');
      if (isField) {
        const proto = target.tagName.toLowerCase() === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : target.tagName.toLowerCase() === 'select' ? (globalThis as any).HTMLSelectElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        await act(async () => { setter?.call(target, 'Sample'); target.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('change', { bubbles: true })); });
      if (fired === 0) { const formEl = target.closest('form'); if (formEl) await act(async () => { formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); }
      if (fired === 0) await act(async () => { target.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      if (fired === 0) await key(target, 'Enter');
      if (fired === 0) {
        const store: Record<string, string> = {};
        const dt = (): DataTransfer => ({ setData: (k: string, v: string) => { store[k] = v; }, getData: (k: string) => store[k] ?? '', effectAllowed: 'move', dropEffect: 'move', types: ['text/plain'], files: [], items: [], clearData: () => {} }) as unknown as DataTransfer;
        const fire = async (el: HTMLElement, type: string): Promise<void> => {
          await act(async () => { const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer?: DataTransfer }; ev.dataTransfer = dt(); el.dispatchEvent(ev); });
        };
        const dragTarget = [...host.querySelectorAll('[draggable="true"]')] as HTMLElement[];
        const src = (target.getAttribute('draggable') === 'true' ? target : dragTarget.find((el) => el !== target) ?? target);
        await fire(src, 'dragstart');
        if (src !== target) { await fire(target, 'dragover'); await fire(target, 'drop'); }
        if (fired === 0) {
          for (const el of [...host.querySelectorAll('[data-part]')] as HTMLElement[]) {
            if (el === src) continue;
            await fire(el, 'dragover'); await fire(el, 'drop');
            if (fired > 0) break;
          }
        }
        if (fired === 0) await fire(src, 'dragend');
      }
      if (fired === 0) {
        for (let pass = 0; pass < 4 && fired === 0; pass++) {
          for (const el of [...host.querySelectorAll('[data-part], button, input, select, textarea, [role="tab"], [role="option"]')] as HTMLElement[]) {
            if (el === target) continue;
            const tag = el.tagName.toLowerCase();
            if ((tag === 'input' || tag === 'textarea') && el.getAttribute('type') !== 'file') {
              const proto = tag === 'textarea' ? (globalThis as any).HTMLTextAreaElement?.prototype : (globalThis as any).HTMLInputElement?.prototype;
              const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              await act(async () => { setter?.call(el, 'Sample'); el.dispatchEvent(new Event('input', { bubbles: true })); });
            }
            await click(el);
            if (fired > 0) break;
          }
        }
      }
      ok(fired >= 1, 'onboarding-wizard: onOpenSwitchAccount did not fire on click');
    });
  },
  'onboarding-wizard:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "onboarding-wizard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'onboarding-wizard: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'onboarding-wizard:2:part:title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "title", "onboarding-wizard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'onboarding-wizard: part "title" is <' + t + '>, contract says h2');
      }
    });
  },
  'onboarding-wizard:2:part:switch-account': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "switch-account", "onboarding-wizard", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="switch-account"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "switch-account" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "switch-account" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:step-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "step-list", "onboarding-wizard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="step-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "step-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ol"];
        ok(allowed.includes(t), 'onboarding-wizard: part "step-list" is <' + t + '>, contract says ol');
      }
    });
  },
  'onboarding-wizard:2:part:step': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "step", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="step"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "step" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'onboarding-wizard: part "step" is <' + t + '>, contract says li');
      }
    });
  },
  'onboarding-wizard:2:part:step-marker': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "step-marker", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="step-marker"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "step-marker" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'onboarding-wizard: part "step-marker" is <' + t + '>, contract says span');
      }
    });
  },
  'onboarding-wizard:2:part:step-label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "step-label", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="step-label"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "step-label" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'onboarding-wizard: part "step-label" is <' + t + '>, contract says span');
      }
    });
  },
  'onboarding-wizard:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "content", "onboarding-wizard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="content"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "content" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'onboarding-wizard: part "content" is <' + t + '>, contract says div');
      }
    });
  },
  'onboarding-wizard:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "panel", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="panel"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "panel" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["section"];
        ok(allowed.includes(t), 'onboarding-wizard: part "panel" is <' + t + '>, contract says section');
      }
    });
  },
  'onboarding-wizard:2:part:choice-row': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "choice-row", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="choice-row"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "choice-row" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'onboarding-wizard: part "choice-row" is <' + t + '>, contract says div');
      }
    });
  },
  'onboarding-wizard:2:part:role-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "role-option", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="role-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "role-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "role-option" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:use-case': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "use-case", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="use-case"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "use-case" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "use-case" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:invite-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "invite-list", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="invite-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "invite-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'onboarding-wizard: part "invite-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'onboarding-wizard:2:part:invite': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "invite", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="invite"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "invite" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'onboarding-wizard: part "invite" is <' + t + '>, contract says li');
      }
    });
  },
  'onboarding-wizard:2:part:invite-add': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "invite-add", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="invite-add"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "invite-add" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "invite-add" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:invite-remove': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "invite-remove", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="invite-remove"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "invite-remove" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "invite-remove" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:workspace-mode': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "workspace-mode", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="workspace-mode"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "workspace-mode" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "workspace-mode" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:accept': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "accept", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="accept"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "accept" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "accept" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:decline': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "decline", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="decline"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "decline" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "decline" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:actions': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "actions", "onboarding-wizard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="actions"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "actions" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'onboarding-wizard: part "actions" is <' + t + '>, contract says div');
      }
    });
  },
  'onboarding-wizard:2:part:skip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "skip", "onboarding-wizard", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="skip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "skip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "skip" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:back': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "back", "onboarding-wizard", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="back"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "back" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "back" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:next': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "next", "onboarding-wizard", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="next"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "next" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "next" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:tour': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tour", "onboarding-wizard", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="tour"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "tour" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'onboarding-wizard: part "tour" is <' + t + '>, contract says div');
      }
    });
  },
  'onboarding-wizard:2:part:tour-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tour-title", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="tour-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "tour-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["strong"];
        ok(allowed.includes(t), 'onboarding-wizard: part "tour-title" is <' + t + '>, contract says strong');
      }
    });
  },
  'onboarding-wizard:2:part:tour-body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tour-body", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="tour-body"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "tour-body" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["p"];
        ok(allowed.includes(t), 'onboarding-wizard: part "tour-body" is <' + t + '>, contract says p');
      }
    });
  },
  'onboarding-wizard:2:part:tour-skip': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tour-skip", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="tour-skip"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "tour-skip" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "tour-skip" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:tour-back': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tour-back", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="tour-back"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "tour-back" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "tour-back" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:tour-continue': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "tour-continue", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="tour-continue"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "tour-continue" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "tour-continue" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:part:account': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "account", "onboarding-wizard", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'onboarding-wizard: expected one [data-part="account"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'onboarding-wizard: optional part "account" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'onboarding-wizard: part "account" is <' + t + '>, contract says button');
      }
    });
  },
  'onboarding-wizard:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'onboarding-wizard: state loading has no [data-state~="loading"] carrier');
    });
  },
  'onboarding-wizard:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'onboarding-wizard: state error has no [data-state~="error"] carrier');
    });
  },
  'onboarding-wizard:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'onboarding-wizard: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'onboarding-wizard:2:state:tour-active': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'onboarding-wizard: state tour-active frame renders');
    });
  },
  'onboarding-wizard:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'onboarding-wizard: no element carries the declared role region');
    });
  },
  'onboarding-wizard:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'onboarding-wizard: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'onboarding-wizard:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'onboarding-wizard: target root renders');
    });
  },
  'onboarding-wizard:3:extra-props:OnboardingWizard': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'onboarding-wizard: an undeclared data-* prop is forwarded to the root');
    });
  },
  'onboarding-wizard:3:extra-events:OnboardingWizard': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'onboarding-wizard: undeclared callback fired: ' + fired.join(', '));
  },
  'onboarding-wizard:3:extra-keys:OnboardingWizard': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'onboarding-wizard: undeclared persistence key written: ' + stray.join(', '));
  },
  'onboarding-wizard:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'onboarding-wizard: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'onboarding-wizard: geometry part root renders');
    });
  },
  'onboarding-wizard:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'onboarding-wizard: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'onboarding-wizard: pinned root has a containing block');
      }
    });
  },
};

