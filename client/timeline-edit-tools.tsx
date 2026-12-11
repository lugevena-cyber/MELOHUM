import { WorkspaceButton } from "./workspace-command";
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { useLayoutEffect,useRef,useState } from 'react';
import { createStore, useStore } from 'zustand';
import { useRecordingLock } from './workspace-performance';
import { useWorkspacePage } from './workspace-location';

type Actions={scissors:()=>void;remove:()=>void;undo:(forward:boolean)=>void};
type State={scissors:boolean;canDelete:boolean;canUndo:boolean;canRedo:boolean};
type ViewState=State&{status:string};
const instructions='拖动片段移动，拖两侧裁剪 · 剪刀点击或双击切开 · Delete 删除选中片段';
export function mountTimelineEditTools(host:HTMLElement,statusHost:HTMLElement,actions:Actions) {
 const root=createRoot(host);
 const statusRoot=createRoot(statusHost);
 const store=createStore<ViewState>(()=>({scissors:false,canDelete:false,canUndo:false,canRedo:false,status:instructions}));
 function Tools(){
  const scissors=useStore(store,state=>state.scissors);
  const canDelete=useStore(store,state=>state.canDelete);
  const canUndo=useStore(store,state=>state.canUndo);
  const canRedo=useStore(store,state=>state.canRedo);
  const locked=useRecordingLock();
  return <>
  <button id="timelineScissors" type="button" aria-pressed={scissors} onClick={actions.scissors}>✂ 剪刀</button>
  <button id="timelineDeleteRegion" type="button" disabled={locked||!canDelete} onClick={actions.remove}>删除片段</button>
  <WorkspaceButton id="trackLayoutUndo" type="button" disabled={locked||!canUndo} onClick={()=>actions.undo(false)}>↶ 撤销音轨操作</WorkspaceButton>
  <WorkspaceButton id="trackLayoutRedo" type="button" disabled={locked||!canRedo} onClick={()=>actions.undo(true)}>↷ 重做</WorkspaceButton>
  </>;
 }
 function Status(){
  return <output id="trackLayoutStatus" aria-live="polite">{useStore(store,state=>state.status)}</output>;
 }
 flushSync(()=>{root.render(<Tools/>);statusRoot.render(<Status/>);});
 return {
  render: (state:State) => store.setState({...state,status:instructions}),
  updateStatus: (status:string) => store.setState({status}),
 };
}
export function mountRepeatMenu(container:HTMLElement,repeat:(count:number)=>void) {
 const root=createRoot(container);
 function RepeatForm({x,y,anchor}:{x:number;y:number;anchor:HTMLElement}) {
  const page=useWorkspacePage();
  const [count,setCount]=useState("1");
  const [position,setPosition]=useState({left:x,top:y});
  const input=useRef<HTMLInputElement>(null);
  const popover=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
   const host=popover.current!;
   host.showPopover();
   function fitViewport() {
    const {width,height}=host.getBoundingClientRect();
    setPosition({left:Math.max(4,Math.min(x,window.innerWidth-width-4)),top:Math.max(4,Math.min(y,window.innerHeight-height-4))});
   }
   fitViewport();
   window.addEventListener("resize",fitViewport);
   input.current?.focus({preventScroll:true});input.current?.select();
   return ()=>{
    window.removeEventListener("resize",fitViewport);
    if(host.matches(":popover-open"))host.hidePopover();
   };
  },[x,y]);
  useLayoutEffect(()=>{
   if(page!=="arrangement"&&popover.current?.matches(":popover-open"))popover.current.hidePopover();
  },[page]);
  function close(restore:boolean) {
   popover.current?.hidePopover();
   if(restore&&anchor.isConnected)anchor.focus({preventScroll:true});
  }
  return <div id="trackRegionMenu" ref={popover} popover="auto" style={position}><form id="trackRegionRepeatForm"
    onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();event.stopPropagation();close(true);}}}
    onSubmit={event=>{event.preventDefault();close(true);repeat(Number(count));}}>
   <label>重复次数 <input ref={input} id="trackRegionRepeatCount" type="number" min="1" max="32" step="1" value={count} required onChange={event=>setCount(event.target.value)} /></label>
   <button className="outline-action" type="submit">向后重复片段</button>
  </form></div>;
 }
 let revision=0;
 return (x:number,y:number,anchor:HTMLElement)=>flushSync(()=>root.render(<RepeatForm key={++revision} {...{x,y,anchor}} />));
}
