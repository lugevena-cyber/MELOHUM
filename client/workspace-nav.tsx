import { workspacePageIds, workspacePages } from './workspace-routes';
import type { WorkspacePage } from './workspace-routes';

export function WorkspaceNav({ view, onNavigate }: {
  view: WorkspacePage;
  onNavigate?: (page: WorkspacePage) => void;
}) {
  return workspacePageIds.map(page => (
    <button
      key={page}
      className={page === view ? 'nav-item active' : 'nav-item'}
      type="button"
      data-view={page}
      aria-current={page === view ? 'page' : undefined}
      onClick={onNavigate ? () => onNavigate(page) : undefined}
    >
      {workspacePages[page].label}
    </button>
  ));
}
