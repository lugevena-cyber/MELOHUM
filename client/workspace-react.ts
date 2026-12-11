import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";

const roots=new WeakMap<HTMLElement,ReturnType<typeof createRoot>>();
export function hasWorkspaceRoot(host:HTMLElement){return roots.has(host);}
export function renderWorkspaceControl(host:HTMLElement,content:ReactNode){
  let root=roots.get(host);
  if(!root){root=createRoot(host);roots.set(host,root);}
  const target=root;
  flushSync(()=>target.render(content));
}
