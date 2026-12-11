import type { ComponentPropsWithoutRef } from "react";
import { flushSync } from "react-dom";
import { createStore, useStore } from "zustand";
import { workspacePages } from "./workspace-routes";
import type { WorkspacePage } from "./workspace-routes";

const location = createStore<WorkspacePage>(()=>"studio");
export const useWorkspacePage=()=>useStore(location);

function showWorkspacePage(page: WorkspacePage) {
  flushSync(()=>location.setState(page,true));
}

export const workspaceLocation = {
  getState:location.getState,
  subscribe:location.subscribe,
  show:showWorkspacePage,
};

export function WorkspacePanel({page,className,...props}: ComponentPropsWithoutRef<"section"> & {page:WorkspacePage}) {
  const active=useStore(location,current=>current===page);
  return <section {...props} id={page+"View"} className={`view-panel ${className}${active?" active":""}`} hidden={!active} />;
}

export function WorkspaceShortcut() {
  const page=useStore(location);
  return workspacePages[page].shortcuts;
}
