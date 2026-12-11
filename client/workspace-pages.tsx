import { useWorkspaceShortcuts } from "./workspace-shortcuts";
import { createPortal } from "react-dom";
import { renderWorkspaceControl } from "./workspace-react";
import { ArrangementPage } from "./pages/arrangement-page";
import { LabPage } from "./pages/lab-page";
import { ScorePage } from "./pages/score-page";
import { SoundsPage } from "./pages/sounds-page";
import { StudioPage } from "./pages/studio-page";
import { WorksPage } from "./pages/works-page";
import { WorkspaceShortcut } from "./workspace-location";

export function WorkspacePages() {
  useWorkspaceShortcuts();
  return <>
    <StudioPage /><WorksPage /><LabPage /><ArrangementPage /><SoundsPage /><ScorePage />
  </>;
}

export function mountWorkspacePages() {
  const host=document.getElementById("workspacePages");
  const shortcut=document.getElementById("workspaceShortcutHost");
  if(!host||!shortcut)return;
  renderWorkspaceControl(host,<><WorkspacePages />{createPortal(<WorkspaceShortcut />,shortcut)}</>);
}
