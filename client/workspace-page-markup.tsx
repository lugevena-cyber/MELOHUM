import { renderToStaticMarkup } from 'react-dom/server';
import { WorkspacePages } from './workspace-pages';
import { AiSettingsPage } from './pages/ai-settings-page';
import { WorkspaceShell } from './workspace-shell';
import { WorkspaceDialogs } from './workspace-dialogs';

export function renderWorkspacePage(template: string) {
  const app = renderToStaticMarkup(
    <>
      <WorkspaceShell>
        <main id="workspacePages"><WorkspacePages /></main>
      </WorkspaceShell>
      <WorkspaceDialogs />
    </>,
  );
  return template.replace('<!-- workspace-app -->', () => app);
}

export function renderAiSettingsPage(template: string) {
  return template.replace('<!-- ai-settings-app -->', () => renderToStaticMarkup(<AiSettingsPage />));
}
