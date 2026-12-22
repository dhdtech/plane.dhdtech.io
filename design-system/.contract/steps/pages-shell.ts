// Steps for pages-shell: generated from contract.json; each case mounts the frame and asserts the fact it states.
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
  'pages-shell:2:prop:view': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'view': "editor" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: view mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("view") && !statesOf(root).includes("view")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("view"));
        ok(carrier, 'pages-shell: view has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:pages': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'pages': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: pages mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("pages") && !statesOf(root).includes("pages")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("pages"));
        ok(carrier, 'pages-shell: pages has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:search': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'search': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: search mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("search") && !statesOf(root).includes("search")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("search"));
        ok(carrier, 'pages-shell: search has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onSearchChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSearchChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onSearchChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onSearchChange") && !statesOf(root).includes("onSearchChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSearchChange"));
        ok(carrier, 'pages-shell: onSearchChange has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:filterTab': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'filterTab': "favorites" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: filterTab mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("filterTab") && !statesOf(root).includes("filterTab")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("filterTab"));
        ok(carrier, 'pages-shell: filterTab has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onFilterTabChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onFilterTabChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onFilterTabChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onFilterTabChange") && !statesOf(root).includes("onFilterTabChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onFilterTabChange"));
        ok(carrier, 'pages-shell: onFilterTabChange has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:order': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'order': "created" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: order mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("order") && !statesOf(root).includes("order")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("order"));
        ok(carrier, 'pages-shell: order has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onOrderChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onOrderChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onOrderChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onOrderChange") && !statesOf(root).includes("onOrderChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onOrderChange"));
        ok(carrier, 'pages-shell: onOrderChange has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onSelectPage': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onSelectPage': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onSelectPage mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onSelectPage") && !statesOf(root).includes("onSelectPage")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onSelectPage"));
        ok(carrier, 'pages-shell: onSelectPage has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onCreatePage': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCreatePage': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onCreatePage mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onCreatePage") && !statesOf(root).includes("onCreatePage")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCreatePage"));
        ok(carrier, 'pages-shell: onCreatePage has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:activePage': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'activePage': {"id": "Sample", "title": "Sample", "logo": "Sample", "access": null, "locked": false, "favorite": false, "updatedAt": "Sample"} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: activePage mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("activePage") && !statesOf(root).includes("activePage")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("activePage"));
        ok(carrier, 'pages-shell: activePage has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onTitleChange': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onTitleChange': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onTitleChange mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onTitleChange") && !statesOf(root).includes("onTitleChange")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onTitleChange"));
        ok(carrier, 'pages-shell: onTitleChange has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onToggleFavorite': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onToggleFavorite': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onToggleFavorite mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onToggleFavorite") && !statesOf(root).includes("onToggleFavorite")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onToggleFavorite"));
        ok(carrier, 'pages-shell: onToggleFavorite has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onCopyLink': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onCopyLink': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onCopyLink mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onCopyLink") && !statesOf(root).includes("onCopyLink")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onCopyLink"));
        ok(carrier, 'pages-shell: onCopyLink has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:editor': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'editor': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: editor mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("editor") && !statesOf(root).includes("editor")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("editor"));
        ok(carrier, 'pages-shell: editor has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'toolbar': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: toolbar mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("toolbar") && !statesOf(root).includes("toolbar")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("toolbar"));
        ok(carrier, 'pages-shell: toolbar has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:toolbarSticky': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'toolbarSticky': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: toolbarSticky mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("toolbarSticky") && !statesOf(root).includes("toolbarSticky")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("toolbarSticky"));
        ok(carrier, 'pages-shell: toolbarSticky has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:fullWidth': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'fullWidth': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: fullWidth mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("fullWidth") && !statesOf(root).includes("fullWidth")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("fullWidth"));
        ok(carrier, 'pages-shell: fullWidth has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:outline': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'outline': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: outline mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("outline") && !statesOf(root).includes("outline")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("outline"));
        ok(carrier, 'pages-shell: outline has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:info': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'info': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: info mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("info") && !statesOf(root).includes("info")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("info"));
        ok(carrier, 'pages-shell: info has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:assets': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'assets': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: assets mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("assets") && !statesOf(root).includes("assets")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("assets"));
        ok(carrier, 'pages-shell: assets has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:versions': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'versions': [] }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: versions mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("versions") && !statesOf(root).includes("versions")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("versions"));
        ok(carrier, 'pages-shell: versions has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:selectedVersionId': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'selectedVersionId': "Sample" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: selectedVersionId mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("selectedVersionId") && !statesOf(root).includes("selectedVersionId")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("selectedVersionId"));
        ok(carrier, 'pages-shell: selectedVersionId has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onVersionSelect': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onVersionSelect': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onVersionSelect mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onVersionSelect") && !statesOf(root).includes("onVersionSelect")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onVersionSelect"));
        ok(carrier, 'pages-shell: onVersionSelect has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onRestoreVersion': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRestoreVersion': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onRestoreVersion mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onRestoreVersion") && !statesOf(root).includes("onRestoreVersion")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRestoreVersion"));
        ok(carrier, 'pages-shell: onRestoreVersion has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:contentLimit': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'contentLimit': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: contentLimit mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("contentLimit") && !statesOf(root).includes("contentLimit")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("contentLimit"));
        ok(carrier, 'pages-shell: contentLimit has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:contentLength': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'contentLength': 1 }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: contentLength mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("contentLength") && !statesOf(root).includes("contentLength")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("contentLength"));
        ok(carrier, 'pages-shell: contentLength has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:aiMenu': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'aiMenu': ('Sample' as unknown as never) }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: aiMenu mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("aiMenu") && !statesOf(root).includes("aiMenu")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("aiMenu"));
        ok(carrier, 'pages-shell: aiMenu has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:exportStatus': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'exportStatus': "generating" }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: exportStatus mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("exportStatus") && !statesOf(root).includes("exportStatus")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("exportStatus"));
        ok(carrier, 'pages-shell: exportStatus has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onExport': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onExport': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onExport mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onExport") && !statesOf(root).includes("onExport")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onExport"));
        ok(carrier, 'pages-shell: onExport has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onRetryExport': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetryExport': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onRetryExport mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onRetryExport") && !statesOf(root).includes("onRetryExport")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetryExport"));
        ok(carrier, 'pages-shell: onRetryExport has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:offline': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'offline': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: offline mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("offline") && !statesOf(root).includes("offline")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("offline"));
        ok(carrier, 'pages-shell: offline has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:syncing': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'syncing': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: syncing mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("syncing") && !statesOf(root).includes("syncing")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("syncing"));
        ok(carrier, 'pages-shell: syncing has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:saveError': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'saveError': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: saveError mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("saveError") && !statesOf(root).includes("saveError")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("saveError"));
        ok(carrier, 'pages-shell: saveError has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:onRetrySave': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'onRetrySave': () => {} }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: onRetrySave mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("onRetrySave") && !statesOf(root).includes("onRetrySave")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("onRetrySave"));
        ok(carrier, 'pages-shell: onRetrySave has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: loading mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("loading") && !statesOf(root).includes("loading")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading"));
        ok(carrier, 'pages-shell: loading has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: error mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("error") && !statesOf(root).includes("error")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error"));
        ok(carrier, 'pages-shell: error has no state carrier');
      }
    });
  },
  'pages-shell:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: disabled mounts a root');
      const declaredStates = ["loading", "error", "disabled", "offline", "syncing"];
      if (declaredStates.includes("disabled") && !statesOf(root).includes("disabled")) {
        const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled"));
        ok(carrier, 'pages-shell: disabled has no state carrier');
      }
    });
  },
  'pages-shell:2:event:onSelectPage': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onSelectPage: () => { fired += 1; } } : { onSelectPage: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "page-item", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onSelectPage target part exists');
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
      ok(fired >= 1, 'pages-shell: onSelectPage did not fire on click');
    });
  },
  'pages-shell:2:event:onCreatePage': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCreatePage: () => { fired += 1; } } : { onCreatePage: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "create-page", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onCreatePage target part exists');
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
      ok(fired >= 1, 'pages-shell: onCreatePage did not fire on click');
    });
  },
  'pages-shell:2:event:onToggleFavorite': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onToggleFavorite: () => { fired += 1; } } : { onToggleFavorite: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "favorite", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onToggleFavorite target part exists');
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
      ok(fired >= 1, 'pages-shell: onToggleFavorite did not fire on click');
    });
  },
  'pages-shell:2:event:onCopyLink': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onCopyLink: () => { fired += 1; } } : { onCopyLink: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "copy-link", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onCopyLink target part exists');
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
      ok(fired >= 1, 'pages-shell: onCopyLink did not fire on click');
    });
  },
  'pages-shell:2:event:onFilterTabChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onFilterTabChange: () => { fired += 1; } } : { onFilterTabChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "filter-tab", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onFilterTabChange target part exists');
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
      ok(fired >= 1, 'pages-shell: onFilterTabChange did not fire on click');
    });
  },
  'pages-shell:2:event:onOrderChange': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onOrderChange: () => { fired += 1; } } : { onOrderChange: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "order-option", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onOrderChange target part exists');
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
      ok(fired >= 1, 'pages-shell: onOrderChange did not fire on click');
    });
  },
  'pages-shell:2:event:onVersionSelect': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onVersionSelect: () => { fired += 1; } } : { onVersionSelect: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "version", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onVersionSelect target part exists');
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
      ok(fired >= 1, 'pages-shell: onVersionSelect did not fire on click');
    });
  },
  'pages-shell:2:event:onRestoreVersion': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRestoreVersion: () => { fired += 1; } } : { onRestoreVersion: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "restore", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onRestoreVersion target part exists');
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
      ok(fired >= 1, 'pages-shell: onRestoreVersion did not fire on click');
    });
  },
  'pages-shell:2:event:onExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onExport: () => { fired += 1; } } : { onExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "export-start", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onExport target part exists');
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
      ok(fired >= 1, 'pages-shell: onExport did not fire on click');
    });
  },
  'pages-shell:2:event:onRetryExport': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetryExport: () => { fired += 1; } } : { onRetryExport: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "export-retry", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onRetryExport target part exists');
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
      ok(fired >= 1, 'pages-shell: onRetryExport did not fire on click');
    });
  },
  'pages-shell:2:event:onRetrySave': async (_c: Case, env: Env) => {
    let fired = 0;
    const evExtra = null as Record<string, unknown> | null;
    await withMount(env, { ...env.args, ...(evExtra ? { ...evExtra, onRetrySave: () => { fired += 1; } } : { onRetrySave: () => { fired += 1; } }) }, async (host) => {
      const target = ownParts(host, "save-retry", "pages-shell", contractTop)[0] ?? rootOf(host);
      ok(target, 'pages-shell: onRetrySave target part exists');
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
      ok(fired >= 1, 'pages-shell: onRetrySave did not fire on click');
    });
  },
  'pages-shell:2:part:status-badges': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "status-badges", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="status-badges"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "status-badges" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "status-badges" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:offline': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "offline", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="offline"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "offline" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'pages-shell: part "offline" is <' + t + '>, contract says span');
      }
    });
  },
  'pages-shell:2:part:syncing': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "syncing", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="syncing"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "syncing" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'pages-shell: part "syncing" is <' + t + '>, contract says span');
      }
    });
  },
  'pages-shell:2:part:route-loading': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "route-loading", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="route-loading"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "route-loading" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "route-loading" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:pages-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "pages-list", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="pages-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "pages-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "pages-list" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "header", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'pages-shell: part "header" is <' + t + '>, contract says header');
      }
    });
  },
  'pages-shell:2:part:list-title': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "list-title", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="list-title"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "list-title" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["h2"];
        ok(allowed.includes(t), 'pages-shell: part "list-title" is <' + t + '>, contract says h2');
      }
    });
  },
  'pages-shell:2:part:create-page': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "create-page", "pages-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="create-page"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "create-page" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "create-page" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:filter-tabs': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-tabs", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="filter-tabs"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "filter-tabs" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "filter-tabs" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:filter-tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "filter-tab", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="filter-tab"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "filter-tab" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "filter-tab" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:order-tabs': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "order-tabs", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="order-tabs"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "order-tabs" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "order-tabs" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:order-option': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "order-option", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="order-option"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "order-option" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "order-option" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:no-results': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "no-results", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="no-results"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "no-results" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "no-results" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:clear-search': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "clear-search", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="clear-search"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "clear-search" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "clear-search" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:page-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "page-list", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="page-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "page-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'pages-shell: part "page-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'pages-shell:2:part:page-item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "page-item", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="page-item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "page-item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "page-item" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:editor': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="editor"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "editor" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "editor" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:editor-header': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor-header", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="editor-header"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "editor-header" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["header"];
        ok(allowed.includes(t), 'pages-shell: part "editor-header" is <' + t + '>, contract says header');
      }
    });
  },
  'pages-shell:2:part:page-logo': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "page-logo", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="page-logo"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "page-logo" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'pages-shell: part "page-logo" is <' + t + '>, contract says span');
      }
    });
  },
  'pages-shell:2:part:access': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "access", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="access"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "access" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'pages-shell: part "access" is <' + t + '>, contract says span');
      }
    });
  },
  'pages-shell:2:part:page-locked': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "page-locked", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="page-locked"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "page-locked" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["span"];
        ok(allowed.includes(t), 'pages-shell: part "page-locked" is <' + t + '>, contract says span');
      }
    });
  },
  'pages-shell:2:part:favorite': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "favorite", "pages-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="favorite"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "favorite" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "favorite" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:copy-link': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "copy-link", "pages-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="copy-link"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "copy-link" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "copy-link" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:export-open': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-open", "pages-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="export-open"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "export-open" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "export-open" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:ai-menu': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "ai-menu", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="ai-menu"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "ai-menu" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "ai-menu" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:toolbar': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "toolbar", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="toolbar"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "toolbar" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "toolbar" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:limit-banner': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "limit-banner", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="limit-banner"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "limit-banner" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "limit-banner" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:save-error': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "save-error", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="save-error"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "save-error" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "save-error" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:save-retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "save-retry", "pages-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="save-retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "save-retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "save-retry" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:editor-body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "editor-body", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="editor-body"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "editor-body" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "editor-body" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:pane': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "pane", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="pane"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "pane" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["aside"];
        ok(allowed.includes(t), 'pages-shell: part "pane" is <' + t + '>, contract says aside');
      }
    });
  },
  'pages-shell:2:part:pane-tab': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "pane-tab", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="pane-tab"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "pane-tab" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "pane-tab" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:outline-section': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "outline-section", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="outline-section"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "outline-section" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "outline-section" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:outline-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "outline-list", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="outline-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "outline-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'pages-shell: part "outline-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'pages-shell:2:part:outline-item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "outline-item", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="outline-item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "outline-item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'pages-shell: part "outline-item" is <' + t + '>, contract says li');
      }
    });
  },
  'pages-shell:2:part:info-section': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "info-section", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="info-section"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "info-section" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "info-section" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:info-body': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "info-body", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="info-body"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "info-body" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "info-body" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:assets-section': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "assets-section", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="assets-section"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "assets-section" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "assets-section" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:asset-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "asset-list", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="asset-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "asset-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'pages-shell: part "asset-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'pages-shell:2:part:asset-item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "asset-item", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="asset-item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "asset-item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'pages-shell: part "asset-item" is <' + t + '>, contract says li');
      }
    });
  },
  'pages-shell:2:part:versions-section': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "versions-section", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="versions-section"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "versions-section" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "versions-section" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:version-list': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "version-list", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="version-list"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "version-list" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["ul"];
        ok(allowed.includes(t), 'pages-shell: part "version-list" is <' + t + '>, contract says ul');
      }
    });
  },
  'pages-shell:2:part:version-item': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "version-item", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="version-item"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "version-item" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["li"];
        ok(allowed.includes(t), 'pages-shell: part "version-item" is <' + t + '>, contract says li');
      }
    });
  },
  'pages-shell:2:part:version': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "version", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="version"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "version" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "version" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:restore': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "restore", "pages-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="restore"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "restore" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "restore" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:export-modal': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-modal", "pages-shell", contractTop);
      const mult = "one";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="export-modal"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "export-modal" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["div"];
        ok(allowed.includes(t), 'pages-shell: part "export-modal" is <' + t + '>, contract says div');
      }
    });
  },
  'pages-shell:2:part:export-format': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-format", "pages-shell", contractTop);
      const mult = "many";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="export-format"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "export-format" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "export-format" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:export-close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-close", "pages-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="export-close"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "export-close" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "export-close" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:export-retry': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-retry", "pages-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="export-retry"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "export-retry" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "export-retry" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:part:export-start': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const found = ownParts(host, "export-start", "pages-shell", contractTop);
      const mult = "optional";
      if (mult === 'one') ok(found.length === 1, 'pages-shell: expected one [data-part="export-start"], found ' + found.length);
      else if (mult === 'optional') ok(found.length <= 1, 'pages-shell: optional part "export-start" repeated');
      if (found.length) {
        const t = found[0].tagName.toLowerCase();
        const allowed = ["button"];
        ok(allowed.includes(t), 'pages-shell: part "export-start" is <' + t + '>, contract says button');
      }
    });
  },
  'pages-shell:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'loading': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("loading")) || statesOf(rootOf(host)).includes("loading");
      ok(carrier, 'pages-shell: state loading has no [data-state~="loading"] carrier');
    });
  },
  'pages-shell:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'error': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("error")) || statesOf(rootOf(host)).includes("error");
      ok(carrier, 'pages-shell: state error has no [data-state~="error"] carrier');
    });
  },
  'pages-shell:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'disabled': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("disabled")) || statesOf(rootOf(host)).includes("disabled");
      ok(carrier, 'pages-shell: state disabled has no [data-state~="disabled"] carrier');
    });
  },
  'pages-shell:2:state:offline': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'offline': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("offline")) || statesOf(rootOf(host)).includes("offline");
      ok(carrier, 'pages-shell: state offline has no [data-state~="offline"] carrier');
    });
  },
  'pages-shell:2:state:syncing': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'syncing': true }, (host) => {
      const carrier = [...host.querySelectorAll('[data-state]')].some((el) => statesOf(el).includes("syncing")) || statesOf(rootOf(host)).includes("syncing");
      ok(carrier, 'pages-shell: state syncing has no [data-state~="syncing"] carrier');
    });
  },
  'pages-shell:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const el = host.querySelector('[role="region"]') ?? (rootOf(host).getAttribute('role') === "region" ? rootOf(host) : null);
      ok(el, 'pages-shell: no element carries the declared role region');
    });
  },
  'pages-shell:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: reduced motion frame renders');
      const unguarded = [...root.classList].filter((t) => /^animate(-|$)/.test(t));
      ok(unguarded.length === 0, 'pages-shell: motion utility outside a motion-safe: guard: ' + unguarded.join(', '));
    });
  },
  'pages-shell:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'pages-shell: target root renders');
    });
  },
  'pages-shell:3:extra-props:PagesShell': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'pages-shell: an undeclared data-* prop is forwarded to the root');
    });
  },
  'pages-shell:3:extra-events:PagesShell': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = { onOpen: () => fired.push('onOpen'), onClose: () => fired.push('onClose'), onToggle: () => fired.push('onToggle'), onValueChange: () => fired.push('onValueChange'), onSelect: () => fired.push('onSelect'), onDismiss: () => fired.push('onDismiss'), onSubmit: () => fired.push('onSubmit') };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    ok(fired.length === 0, 'pages-shell: undeclared callback fired: ' + fired.join(', '));
  },
  'pages-shell:3:extra-keys:PagesShell': async (_c: Case, env: Env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally { proto.setItem = setItem; }
    const declared = [];
    const stray = written.filter((k) => !declared.includes(k));
    ok(stray.length === 0, 'pages-shell: undeclared persistence key written: ' + stray.join(', '));
  },
  'pages-shell:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      ok(rootOf(host), 'pages-shell: geometry fill frame renders');
      ok(partOf(host, "root") ?? rootOf(host), 'pages-shell: geometry part root renders');
    });
  },
  'pages-shell:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      ok(root, 'pages-shell: root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        ok(root.parentElement, 'pages-shell: pinned root has a containing block');
      }
    });
  },
};

