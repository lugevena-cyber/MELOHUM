import { useEffect } from 'react';
import {registerWorkspaceShortcuts} from './workspace-shortcuts';
import { createStore,useStore } from 'zustand';
import { useWorkspacePage } from './workspace-location';
type PitchEvents={
 layer:HTMLElement;canvas:HTMLElement;
 begin:(event:PointerEvent,index:number,action?:string)=>void;
 canvasDown:(event:PointerEvent)=>void;canvasDoubleClick:(event:MouseEvent)=>void;
 move:(event:PointerEvent)=>void;finish:(event:PointerEvent|null,cancelled?:boolean)=>void;
 shortcut:(event:KeyboardEvent)=>void;
};

function eventLifetime(cleanup:()=>void) {
 const controller=new AbortController();
 window.addEventListener('pagehide',event=>{
  cleanup();
  if(!event.persisted)controller.abort();
 },{signal:controller.signal});
 return {signal:controller.signal,dispose(){cleanup();controller.abort();}};
}

export function bindPitchEvents(o:PitchEvents) {
 const cancel=()=>o.finish(null,true);
 const binding=eventLifetime(cancel);
 const index=(event:Event)=>{
  const node=event.target instanceof Element?event.target.closest<HTMLElement>('[data-note-index]'):null;
  return node;
 };
 const unregister=registerWorkspaceShortcuts({page:'studio',down:o.shortcut,release:cancel,priority:5});
 o.layer.addEventListener('pointerdown',event=>{
  const handle=index(event);
  if(handle)o.begin(event,Number(handle.dataset.noteIndex),handle.dataset.editAction);
 },binding);
 o.canvas.addEventListener('pointerdown',o.canvasDown,binding);
 o.canvas.addEventListener('dblclick',o.canvasDoubleClick,binding);
 for(const target of [o.layer,o.canvas]){
  target.addEventListener('pointermove',o.move,binding);
  for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
   target.addEventListener(event,e=>o.finish(e,event!=='pointerup'),binding);
 }
 return ()=>{unregister();binding.dispose();};
}

const pitchEvents=createStore<PitchEvents|null>(()=>null);
export function setPitchEvents(events:PitchEvents) {pitchEvents.setState(events,true);}
export function usePitchEvents() {
 const active=useWorkspacePage()==='studio';
 const events=useStore(pitchEvents);
 useEffect(()=>active&&events?bindPitchEvents(events):undefined,[events,active]);
}

export function bindScoreKeyboard(keyboard:HTMLElement,o:{
 keyDown:(event:KeyboardEvent)=>void;keyUp:(event:KeyboardEvent)=>void;release:()=>void;
 start:(event:PointerEvent)=>void;move:(event:PointerEvent)=>void;end:(event:PointerEvent)=>void;
}) {
 const binding=eventLifetime(o.release);
 registerWorkspaceShortcuts({page:'score',down:o.keyDown,up:o.keyUp,release:o.release});
 keyboard.addEventListener('pointerdown',o.start,binding);
 keyboard.addEventListener('pointermove',o.move,binding);
 for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
  keyboard.addEventListener(event,o.end,binding);
}
