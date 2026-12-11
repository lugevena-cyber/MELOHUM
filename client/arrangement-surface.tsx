import { registerWorkspaceShortcuts } from "./workspace-shortcuts";
import { WorkspaceButton } from "./workspace-command";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ComponentPropsWithoutRef, CSSProperties } from "react";
import { createStore, useStore } from "zustand";
import { useWorkspacePage } from "./workspace-location";

type PanelId="transcriptionPanel"|"stemPanel"|"materialLibraryDetails";
const ui=createStore(()=>({
  progress:0,seconds:0,max:12,label:"00:00.0",seeking:false,rulerStep:12.5,
  panel:null as PanelId|null,reveal:0,
  attachTransport:null as null|(()=>()=>void),
  events:null as null|{key:(e:KeyboardEvent)=>void;outside:(e:MouseEvent)=>void},
}));
export const setArrangementSurface=ui.setState;
export function openAudioPanel(panel:PanelId|null,reveal=false) {
  ui.setState(state=>({panel,reveal:reveal?state.reveal+1:state.reveal}));
}
export function toggleAudioPanel(panel:PanelId) { openAudioPanel(ui.getState().panel===panel?null:panel); }

export function ArrangementAudioPanel({id,...props}:ComponentPropsWithoutRef<"details"> & {id:PanelId}) {
  const open=useStore(ui,state=>state.panel===id);
  const panel=useRef<HTMLDetailsElement>(null);
  const request=useStore(ui,state=>state.reveal);
  const last=useRef(request);
  useLayoutEffect(()=>{
    if(open&&request!==last.current)panel.current?.scrollIntoView({block:"start"});
    last.current=request;
  },[open,request]);
  return <details {...props} ref={panel} id={id} open={open} onToggle={event=>{
    const expanded=event.currentTarget.open;
    if(expanded&&ui.getState().panel!==id)openAudioPanel(id);
    if(!expanded&&ui.getState().panel===id)openAudioPanel(null);
  }} />;
}

export function ArrangementAudioTabs() {
  const panel=useStore(ui,state=>state.panel);
  const panels=[["transcriptionPanel","音频转 MIDI"],["stemPanel","原声分离"],["materialLibraryDetails","素材库房"]] as const;
  return panels.map(([id,name])=><WorkspaceButton key={id} type="button" data-timeline-panel={id}
    aria-controls={id} aria-expanded={panel===id} onClick={()=>toggleAudioPanel(id)}>{name}</WorkspaceButton>);
}

export function ArrangementScroller({children}:ComponentPropsWithoutRef<"div">) {
  const [scroll,setScroll]=useState(0);
  const active=useWorkspacePage()==="arrangement";
  const events=useStore(ui,state=>state.events);
  const attachTransport=useStore(ui,state=>state.attachTransport);
  useEffect(()=>active&&attachTransport?attachTransport():undefined,[active,attachTransport]);
  useEffect(()=>{
    if(!active||!events)return;
    const controller=new AbortController();
    const unregister=registerWorkspaceShortcuts({page:"arrangement",down:events.key});
    document.addEventListener("click",events.outside,{capture:true,signal:controller.signal});
    return ()=>{unregister();controller.abort();};
  },[active,events]);
  return <div className="arrangement-editor" style={{"--track-scroll-top":scroll+"px"} as CSSProperties}
    onScroll={event=>setScroll(event.currentTarget.scrollTop)}>{children}</div>;
}

export function ArrangementTimelineSurface({children}:ComponentPropsWithoutRef<"div">) {
  const step=useStore(ui,state=>state.rulerStep);
  return <div className="arrangement-timeline" style={{"--studio-timeline-step":step+"%"} as CSSProperties}>{children}</div>;
}

export function ArrangementPlayhead() {
  const {progress,seconds,max,label,seeking}=useStore(ui);
  return <div id="arrangementPlayhead" className={seeking?"arrangement-playhead seeking":"arrangement-playhead"} style={{left:progress+"%"}}>
    <button type="button" id="arrangementSeekHandle" role="slider" aria-label="播放位置，左右拖动定位；方向键微调"
      aria-valuemin={0} aria-valuemax={max} aria-valuenow={seconds} aria-valuetext={label}>
      <span aria-hidden="true">▼</span><output id="arrangementSeekTime" aria-hidden="true">{label}</output>
    </button>
  </div>;
}
