import { createStore } from 'zustand/vanilla';
import {
  resolveWorkspacePage, workspacePageIds, workspacePages, workspaceRoute,
} from './workspace-routes';
import type { WorkspacePage } from './workspace-routes';

export function createWorkspaceNavigation(browser: Window, navigate: (view: string) => void) {
  const { document, history, location } = browser;
  const view = createStore<WorkspacePage>(() => 'studio');
  let restoring = false;
  let started = false;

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

  function display(next: WorkspacePage) {
    for (const page of workspacePageIds) {
      const panel = document.getElementById(`${page}View`);
      if (!panel) continue;
      panel.hidden = page !== next;
      panel.classList.toggle('active', page === next);
    }
    document.body.classList.toggle('show-arrangement-studio', next === 'arrangement');
    const shortcut = document.querySelector('.site-footer span:last-child');
    if (shortcut) shortcut.textContent = workspacePages[next].shortcuts;
  }

  function onViewChange(next: WorkspacePage) {
    const page = workspacePages[next];
    view.setState(next, true);
    document.title = `${'title' in page ? page.title : page.label} — Melohum`;
    for (const link of document.querySelectorAll<HTMLElement>('[data-page]')) {
      if (link.dataset.page === next) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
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
      navigate(workspaceRoute(location.search));
    } finally {
      restoring = false;
    }
  }

  return {
    getView: view.getState,
    subscribe: view.subscribe,
    select,
    display,
    onViewChange,
    navigate,
    start() {
      document.addEventListener('click', onResourceClick);
      browser.addEventListener('popstate', onPopState);
      const initial = new URLSearchParams(location.search);
      navigate(workspaceRoute(location.search));
      if (initial.get('study') === 'hong-kong') select('hongkong');
    },
  };
}

export type WorkspaceNavigation = ReturnType<typeof createWorkspaceNavigation>;
