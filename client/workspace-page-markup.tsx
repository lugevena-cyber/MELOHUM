import { renderToStaticMarkup } from 'react-dom/server';
import { ArrangementPage } from './pages/arrangement-page';
import { LabPage } from './pages/lab-page';
import { ScorePage } from './pages/score-page';
import { SoundsPage } from './pages/sounds-page';
import { StudioPage } from './pages/studio-page';
import { WorksPage } from './pages/works-page';
import { AiSettingsPage } from './pages/ai-settings-page';
import { WorkspaceShell } from './workspace-shell';
import { WorkspaceDialogs } from './workspace-dialogs';

export function renderWorkspacePage(template: string) {
  const app = renderToStaticMarkup(
    <>
      <WorkspaceShell>
        <main>
          <StudioPage />
          <WorksPage />
          <LabPage />
          <SoundsPage />
          <ArrangementPage />
          <ScorePage />
        </main>
      </WorkspaceShell>
      <WorkspaceDialogs />
    </>,
  );
  return template.replace('<!-- workspace-app -->', () => app);
}

export function renderAiSettingsPage(template: string) {
  return template.replace('<!-- ai-settings-app -->', () => renderToStaticMarkup(<AiSettingsPage />));
}
