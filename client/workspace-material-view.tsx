import { WorkspaceButton } from "./workspace-command";
import { createStore, useStore } from "zustand";
import type { ReactNode } from "react";

const capture = createStore(() => ({
  hasAudio: false, disabled: true, label: "保存录音", status: "录音后可保存原声",
}));

const library = createStore(() => ({
  count: 0, showTrash: false, empty: true, emptyMessage: "正在打开本机素材库…",
  selected: "", hasAudio: false, hasNotes: false, deleted: false, blocked: false,
  canUndo: false, target: "", mode: "melody", storageNote: "", insertAt:"cursor", insertBar:"1", insertTarget:"new", useTimbre:true, search:"", name:"", previewingAudio:false,
}));

export const getMaterialView=library.getState;

export function MaterialTextField({name,change}:{name?:boolean;change?:()=>void}) {
  const field=name?"name":"search";
  const value=useStore(library,state=>state[field]);
  return <input id={name?"materialNameInput":"materialSearch"} type={name?"text":"search"} value={value}
    maxLength={name?60:undefined} placeholder={name?"名称（选填）":"搜索你的灵感片段…"}
    onChange={event=>{library.setState({[field]:event.currentTarget.value});change?.();}} />;
}

export function updateCaptureView(view: ReturnType<typeof capture.getState>) {
  capture.setState(view);
}

export function updateMaterialView(view: Partial<ReturnType<typeof library.getState>>) {
  library.setState(view);
}

export function MaterialCaptureSave({save}: {save?: () => void}) {
  const {disabled, label} = useStore(capture);
  return <WorkspaceButton id="saveMaterialBtn" type="button" disabled={disabled} onClick={save}>{label}</WorkspaceButton>;
}

export function MaterialCaptureDownload({download}: {download?: () => void}) {
  const hasAudio = useStore(capture, state => state.hasAudio);
  return <WorkspaceButton id="downloadStudioAudio" type="button" hidden={!hasAudio} onClick={download}>下载原声</WorkspaceButton>;
}

export function MaterialCaptureStatus() {
  const status = useStore(capture, state => state.status);
  return <output id="studioMaterialStatus" aria-live="polite">{status}</output>;
}

export function MaterialCount() {
  return <b id="materialLibraryCount">{useStore(library, state => state.count)}</b>;
}

export function MaterialSelection() {
  const selected = useStore(library, state => state.selected);
  return <output id="materialSelected">{selected ? `已选：${selected}` : "先选择一段素材"}</output>;
}

export function MaterialEmpty() {
  const {empty, emptyMessage} = useStore(library);
  return <p id="materialEmpty" className="material-empty" hidden={!empty}>{emptyMessage}</p>;
}

export function MaterialStorageNote() {
  const storageNote = useStore(library, state => state.storageNote);
  return <p className="material-footnote" id="materialStorageNote">{storageNote}</p>;
}

export function MaterialTrashToggle({toggle}: {toggle?: () => void}) {
  const showTrash = useStore(library, state => state.showTrash);
  return <button id="materialTrashToggle" type="button" aria-pressed={showTrash} onClick={toggle}>
    {showTrash ? "返回素材库" : "回收站"}
  </button>;
}

export function MaterialOriginalAudio() {
  const previewing=useStore(library,state=>state.previewingAudio);
  return <audio id="materialOriginalAudio" controls hidden={!previewing} />;
}

export function MaterialInsertPosition() {
  const value=useStore(library,state=>state.insertAt);
  return <select id="materialInsertAt" value={value} onChange={event=>library.setState({insertAt:event.currentTarget.value})}>
    <option value="cursor">播放线所在位置</option><option value="bar">指定小节</option>
  </select>;
}

export function MaterialInsertBar() {
  const enabled=useStore(library,state=>state.insertAt==="bar");
  const value=useStore(library,state=>state.insertBar);
  return <input id="materialInsertBar" type="number" min="1" max="999" step="1" value={value} disabled={!enabled}
    onChange={event=>library.setState({insertBar:event.currentTarget.value})} />;
}

export function MaterialInsertMode({change}: {change?: () => void}) {
  const {mode, hasAudio, hasNotes} = useStore(library);
  return <select id="materialInsertMode" value={mode} onChange={event=>{library.setState({mode:event.currentTarget.value});change?.();}}>
    <option value="melody" disabled={!hasNotes}>旋律音符 · 可换音色</option>
    <option value="audio" disabled={!hasAudio}>原声录音 · 保留原速与原音高</option>
  </select>;
}

export function MaterialInsertTarget({change}: {change?: (target: string) => void}) {
  const target = useStore(library, state => state.target);
  const value=useStore(library,state=>state.insertTarget);
  return <select id="materialInsertTarget" value={target?value:"new"} onChange={event=>{
    const insertTarget=event.currentTarget.value;
    library.setState({insertTarget,useTimbre:insertTarget==="new"});
    change?.(insertTarget);
  }}>
    <option value="new">新建一条音轨</option>
    <option value="current" disabled={!target}>{target ? `当前轨：${target}` : "当前音轨（未选择）"}</option>
  </select>;
}

export function MaterialUseTimbre() {
  const mode = useStore(library, state => state.mode);
  return <input id="materialUseTimbre" type="checkbox" checked={useStore(library,state=>state.useTimbre)} disabled={mode === "audio"}
    onChange={event=>library.setState({useTimbre:event.currentTarget.checked})} />;
}

type MaterialAction = "original" | "melody" | "midi" | "export" | "remove" | "insert" | "undo";

export function MaterialActionButton({id, action, run, children}: {
  id: string; action: MaterialAction; run?: () => void; children?: ReactNode;
}) {
  const view = useStore(library);
  const enabled = {
    original: view.hasAudio, melody: view.hasNotes, midi: view.hasAudio && !view.deleted,
    export: Boolean(view.selected), remove: Boolean(view.selected),
    insert: Boolean(view.selected) && !view.deleted, undo: view.canUndo,
  }[action];
  return <button id={id} type="button" className={action === "insert" ? "material-primary" : undefined}
    hidden={action === "midi" && !enabled} disabled={!enabled || view.blocked} onClick={run}>
    {action === "remove" ? (view.deleted ? "恢复素材" : "移入回收站") : children}
  </button>;
}
