// Start after the workspace controllers and their initial DOM bindings.
const workspaceNavigation = MeldWorkspaceNavigation.createWorkspaceNavigation(window, switchView, MeldWorkspaceUI.workspaceLocation);
globalThis.MeldWorkspacePages = workspaceNavigation;
workspaceNavigation.start();
