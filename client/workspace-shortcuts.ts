import { useEffect } from "react";
import { workspaceLocation } from "./workspace-location";
import type { WorkspacePage } from "./workspace-routes";

type Shortcut={page:WorkspacePage;down:(event:KeyboardEvent)=>void;up?:(event:KeyboardEvent)=>void;release?:()=>void;priority?:number};
const handlers=new Set<Shortcut>();
export function registerWorkspaceShortcuts(handler:Shortcut){
  handlers.add(handler);
  return ()=>{handlers.delete(handler);handler.release?.();};
}
export function useWorkspaceShortcuts(){
  useEffect(()=>{
    const controller=new AbortController();
    const options={signal:controller.signal};
    const current=()=>[...handlers].filter(handler=>handler.page===workspaceLocation.getState());
    const release=()=>current().forEach(handler=>handler.release?.());
    document.addEventListener("keydown",event=>{
      const target=event.target instanceof Element?event.target:null;
      if(event.defaultPrevented||event.isComposing||target?.closest("input,textarea,select,[contenteditable]:not([contenteditable=false])")||document.querySelector("dialog[open]"))return;
      if(event.code==="Space"&&target?.closest("button,summary,a[href],[role=button],[role=slider]"))return;
      for(const handler of current().sort((a,b)=>(b.priority??0)-(a.priority??0))){
        handler.down(event);
        if(event.defaultPrevented)break;
      }
    },options);
    document.addEventListener("keyup",event=>current().forEach(handler=>handler.up?.(event)),options);
    window.addEventListener("blur",release,options);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)release();},options);
    window.addEventListener("pagehide",release,options);
    const stop=workspaceLocation.subscribe((page,previous)=>{
      if(page!==previous)for(const handler of handlers)if(handler.page===previous)handler.release?.();
    });
    return ()=>{release();controller.abort();stop();};
  },[]);
}
