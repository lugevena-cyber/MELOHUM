import { useEffect, useState } from "react";
import { createStore, useStore } from "zustand";
import { useRecordingLock } from "./workspace-performance";

type TempoField="studio"|"arrangement";
const tempo=createStore<Record<TempoField,number>>(()=>({studio:84,arrangement:84}));
const normalize=(value:number)=>Math.max(50,Math.min(160,value||84));
export const getStudioTempo=()=>tempo.getState().studio;
export function setWorkspaceTempo(field:TempoField,value:number) {
  tempo.setState({[field]:normalize(value)});
}

export function WorkspaceTempo({field,commit}:{field:TempoField;commit?:(tempo:number)=>void}) {
  const value=useStore(tempo,state=>state[field]);
  const disabled=useRecordingLock();
  const [draft,setDraft]=useState(String(value));
  useEffect(()=>setDraft(String(value)),[value]);
  return <input id={field==="studio"?"tempoInput":"arrangementTempoInput"} type="number"
    min="50" max="160" step="1" disabled={disabled} value={draft}
    aria-label={field==="studio"?"速度 BPM":"编曲速度 BPM"}
    onChange={event=>setDraft(event.currentTarget.value)}
    onBlur={event=>{
      const next=normalize(Number(event.currentTarget.value));
      setDraft(String(next));
      setWorkspaceTempo(field,next);
      commit?.(next);
    }}
    onKeyDown={event=>{if(event.key==="Enter")event.currentTarget.blur();}} />;
}
