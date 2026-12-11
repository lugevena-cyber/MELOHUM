import { WorkspaceButton } from "./workspace-command";
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { useLayoutEffect,useRef } from 'react';
import { names } from './piano-roll-core';

type Field='notePitch'|'noteStart'|'noteDuration';
type Option={value:number;label:string};
type Model={selected:number;label:string;notes:Option[];pitches:Option[];midi?:number;start?:number;duration?:number;tonic:number;mode:string;
 snapping:boolean;drawing:boolean;canUndo:boolean;canRedo:boolean};
type Actions={select:(index:number)=>void;field:(field:Field,final:boolean)=>void;key:()=>void;snap:(active:boolean)=>void;
 add:()=>void;draw:()=>void;remove:()=>void;step:(direction:number)=>void;undo:(forward:boolean)=>void};

function Inspector({m,a}:{m:Model;a:Actions}) {
 const first=useRef<HTMLInputElement>(null),length=useRef<HTMLInputElement>(null);
 useLayoutEffect(()=>{
  for(const [field,value] of [[first.current,m.start],[length.current,m.duration]] as const){
   if(field&&document.activeElement!==field)field.value=value===undefined?'':String(Math.round(value*1000)/1000);
  }
 });
 const options=(list:Option[])=>list.map(({value,label})=><option key={value} value={value}>{label}</option>);
 return <>
  <div className="pitch-editor-selection"><span className="pitch-editor-badge">↔ 音符编辑</span><output id="pitchSelection" aria-live="polite">{m.label}</output></div>
  <div className="pitch-editor-actions">
   <WorkspaceButton id="pitchAddBtn" type="button" onClick={a.add}>＋ 添加音符</WorkspaceButton>
   <WorkspaceButton id="pitchDrawBtn" type="button" aria-pressed={m.drawing} onClick={a.draw}>{m.drawing?'✓ 点击画布写音符':'画笔添加'}</WorkspaceButton>
   <WorkspaceButton id="pitchDeleteBtn" type="button" disabled={m.midi===undefined} onClick={a.remove}>删除选中</WorkspaceButton>
   <button id="pitchDownBtn" type="button" aria-label="降低音高" disabled={m.midi===undefined||m.midi<=24} onClick={()=>a.step(-1)}>− 音高</button>
   <button id="pitchUpBtn" type="button" aria-label="升高音高" disabled={m.midi===undefined||m.midi>=96} onClick={()=>a.step(1)}>＋ 音高</button>
   <WorkspaceButton id="pitchUndoBtn" type="button" disabled={!m.canUndo} onClick={()=>a.undo(false)}>↶ 撤销</WorkspaceButton>
   <WorkspaceButton id="pitchRedoBtn" type="button" disabled={!m.canRedo} onClick={()=>a.undo(true)}>↷ 重做</WorkspaceButton>
  </div>
  <div className="note-inspector">
   <label>选择音符<select id="noteSelect" aria-label="选择要编辑的音符" value={m.selected} onChange={e=>a.select(Number(e.target.value))}><option value={-1} hidden />{options(m.notes)}</select></label>
   <label>音高<select id="notePitch" aria-label="音符音高" disabled={m.midi===undefined} value={m.midi??''} onChange={()=>a.field('notePitch',true)}><option value="" hidden />{options(m.pitches)}</select></label>
   <label>起点（秒）<input ref={first} id="noteStart" type="number" min="0" max="600" step="0.001" aria-label="音符起点（秒）" disabled={m.midi===undefined} onInput={()=>a.field('noteStart',false)} onBlur={()=>a.field('noteStart',true)}/></label>
   <label>时长（秒）<input ref={length} id="noteDuration" type="number" min="0.01" max="60" step="0.001" aria-label="音符时长（秒）" disabled={m.midi===undefined} onInput={()=>a.field('noteDuration',false)} onBlur={()=>a.field('noteDuration',true)}/></label>
   <label>当前调性 · 主音<select id="editorKeyTonic" aria-label="当前调性主音" value={m.tonic} onChange={a.key}>{names.map((name,i)=><option value={i} key={i}>{name}</option>)}</select></label>
   <label>调式<select id="editorKeyMode" aria-label="编辑调式" value={m.mode} onChange={a.key}><option value="major">自然大调</option><option value="minor">自然小调</option></select></label>
   <label className="inline-check"><input type="checkbox" id="editScaleSnap" checked={m.snapping} onChange={e=>a.snap(e.target.checked)}/> 编辑吸附调内音</label>
   <label className="inline-check"><input type="checkbox" id="noteTimeSnap"/> 1/16 节拍吸附</label>
  </div>
 </>;
}
export function mountStudioInspector(host:HTMLElement,a:Actions) {
 const root=createRoot(host);
 let previous='';
 return (m:Model)=>{
  const next=JSON.stringify(m);
  if(previous===next)return;
  previous=next;
  flushSync(()=>root.render(<Inspector m={m} a={a}/>));
 };
}

