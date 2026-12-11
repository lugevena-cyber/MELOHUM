import {
  resolveWorkspacePage, workspacePages, workspaceRoute,
} from './workspace-routes';
import type { WorkspacePage } from './workspace-routes';

type WorkspaceLocation = {
  getState(): WorkspacePage;
  subscribe(listener:()=>void):()=>void;
  show(page:WorkspacePage):void;
};

export function createWorkspaceNavigation(browser: Window, navigate: (view: string) => void, view:WorkspaceLocation) {
  const { document, history, location } = browser;
  let restoring = false;
  let started = false;
  const route=()=>new URLSearchParams(location.hash?.slice(1)).has("track")?"arrangement":workspaceRoute(location.search);

  function select(requested: unknown) {
    const next = resolveWorkspacePage(requested);
    if (!next) return;
    if (requested === 'hongkong') {
      const drawer = document.querySelector<HTMLDetailsElement>('#arrangementDemoDrawer');
      if (drawer) drawer.open = true;
    }
    if (requested === 'dx7') {
      const details = document.getElementById('dx7LibraryHost')?.closest('details');
      if (details) details.open = true;
    }
    return next;
  }


  function onViewChange(next: WorkspacePage) {
    const page = workspacePages[next];
    view.show(next);
    document.title = `${'title' in page ? page.title : page.label} — Uh Hum 嗯哼编曲`;
    if (restoring) return;
    const url = new URL(location.href);
    for (const name of ['stems', 'study', 'library', 'preview']) url.searchParams.delete(name);
    url.searchParams.set('page', next);
    try {
      if (!started) {
        history.replaceState(null, '', url);
        started = true;
      } else if (url.href !== location.href) {
        history.pushState(null, '', url);
      }
    } catch {
      // Some browsers disallow history changes in local file mode.
    }
  }

  function onResourceClick(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
        event.metaKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[data-page]');
    if (!link?.dataset.page || !resolveWorkspacePage(link.dataset.page)) return;
    event.preventDefault();
    navigate(link.dataset.page);
  }

  function onPopState() {
    restoring = true;
    try {
      navigate(route());
    } finally {
      restoring = false;
    }
  }

  return {
    getView: view.getState,
    subscribe: view.subscribe,
    select,
    onViewChange,
    navigate,
    start() {
      document.addEventListener('click', onResourceClick);
      browser.addEventListener('popstate', onPopState);
      const initial = new URLSearchParams(location.search);
      navigate(route());
      if (initial.get('study') === 'hong-kong') select('hongkong');
    },
  };
}

export type WorkspaceNavigation = ReturnType<typeof createWorkspaceNavigation>;
