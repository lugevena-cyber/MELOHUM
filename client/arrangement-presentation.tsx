import { WorkspaceButton } from "./workspace-command";
import type { ComponentPropsWithoutRef } from "react";
import { createStore,useStore } from "zustand";

const panel=createStore(()=>({drumSequencer:false,storageNote:"编曲草稿保存在本机；保存作品可同步到已登录账户"}));
export const setArrangementPanel=panel.setState;
export const useArrangementPanel=<T,>(select:(state:ReturnType<typeof panel.getState>)=>T)=>useStore(panel,select);

export function DrumSequencer() {
  const visible=useArrangementPanel(state=>state.drumSequencer);
  return <section className="drum-step-panel" id="drumStepPanel" aria-label="16 步鼓机" hidden={!visible}>
    <div className="drum-step-heading"><div><strong>16 步鼓机</strong><p>当前待录轨 · 从所选开始拍写入一小节 · 每步为十六分音符</p></div><div className="drum-pattern-actions" id="drumPatternHost" /></div>
    <div className="drum-step-scroll"><div id="drumStepLanes" /></div>
  </section>;
}

export function ArrangementStorageNote() {
  return <span id="arrangementFooterStorage">{useArrangementPanel(state=>state.storageNote)}</span>;
}

const loop=createStore(()=>({
  barActive:false,barStatus:"",sectionActive:false,sectionAvailable:false,
  sectionStatus:"当前编曲没有段落，可载入示范曲",nowPlaying:"",
}));
export const setLoopView=loop.setState;

export function SectionLoop({toggle}: {toggle?:()=>void}) {
  const {sectionActive,sectionAvailable}=useStore(loop);
  return <WorkspaceButton className="outline-action" id="arrangementLoopBtn" type="button" aria-describedby="arrangementLoopRange"
    aria-pressed={sectionActive} disabled={!sectionAvailable} onClick={toggle}>{sectionActive?"段落循环 · 开":"段落循环"}</WorkspaceButton>;
}

export function BarLoop({submit}: {submit?:()=>void}) {
  const {barActive,barStatus}=useStore(loop);
  return <form className="arrangement-bar-loop" id="arrangementBarLoopForm" onSubmit={event=>{event.preventDefault();submit?.();}}>
    <label>起始小节 <input id="arrangementBarLoopStart" type="number" min="1" step="1" defaultValue="1" required /></label>
    <label>结束小节 <input id="arrangementBarLoopEnd" type="number" min="1" step="1" defaultValue="4" required /></label>
    <WorkspaceButton className="outline-action" type="submit" id="arrangementBarLoopBtn" aria-pressed={barActive}>{barActive?"停止小节循环":"循环选中轨道"}</WorkspaceButton>
    <output id="arrangementBarLoopStatus" aria-live="polite">{barStatus}</output>
  </form>;
}

export function SectionPlayback() {
  const range=useStore(loop,state=>state.sectionStatus);
  const now=useStore(loop,state=>state.nowPlaying);
  return <><output id="arrangementLoopRange" aria-live="polite">{range}</output><span id="templateNowPlaying">{now}</span></>;
}

type DemoName="night"|"afterglow";
type DemoView={loading:boolean;canRestore:boolean;canUndo:boolean;editLabel:string;status:string};
const initialDemo={loading:false,canRestore:false,canUndo:false,editLabel:"载入可编辑音符",status:""};
const demos=createStore<Record<DemoName,DemoView>>(()=>({night:initialDemo,afterglow:initialDemo}));
export function setDemoView(demo:DemoName,view:Partial<DemoView>) {
  demos.setState(current=>({[demo]:{...current[demo],...view}}));
}
export function DemoButton({demo,action,children,...props}: ComponentPropsWithoutRef<"button">&{
  demo:DemoName;action:"load"|"edit"|"restore"|"undo";
}) {
  const view=useStore(demos,state=>state[demo]);
  return <button type="button" {...props} hidden={action==="undo"&&!view.canUndo}
    disabled={view.loading||(action==="restore"&&!view.canRestore)}>{action==="edit"?view.editLabel:children}</button>;
}
export function DemoStatus({demo}: {demo:DemoName}) {
  const status=useStore(demos,state=>state[demo].status);
  return <p id={demo==="night"?"nightPocketStatus":"afterglowDriveStatus"}
    className={demo==="afterglow"?"afterglow-status":undefined} role="status">{status}</p>;
}
