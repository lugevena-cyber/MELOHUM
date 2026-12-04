import { renderToStaticMarkup } from 'react-dom/server';
import { ArrangementPage } from './pages/arrangement-page';
import { LabPage } from './pages/lab-page';
import { ScorePage } from './pages/score-page';
import { SoundsPage } from './pages/sounds-page';
import { StudioPage } from './pages/studio-page';
import { WorksPage } from './pages/works-page';
import { WorkspaceNav } from './workspace-nav';

export function renderWorkspacePage(template: string) {
  const main = renderToStaticMarkup(
    <main>
      <StudioPage />
      <WorksPage />
      <LabPage />
      <SoundsPage />
      <ArrangementPage />
      <ScorePage />
    </main>,
  );
  return template
    .replace('<!-- workspace-nav -->', () => renderToStaticMarkup(<WorkspaceNav view="studio" />))
    .replace('<!-- workspace-pages -->', () => main);
}
