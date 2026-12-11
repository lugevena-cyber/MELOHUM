import { useWorkspacePage } from "./workspace-location";
import { WorkspaceButton } from "./workspace-command";
import type { ComponentPropsWithoutRef, CSSProperties } from "react";
import { createStore, useStore } from "zustand";

const studio = createStore(() => ({
  pitchView: "pitch", scaleSnap: false, canSave: false, canExport: false,
}));
export const setStudioControls = studio.setState;

export function StudioAction({action,...props}: ComponentPropsWithoutRef<"button"> & {action:"save"|"export"}) {
  const {canSave,canExport} = useStore(studio);
  const page=useWorkspacePage();
  return <WorkspaceButton {...props} disabled={action==="save"?!canSave:!canExport}
    hidden={page!=="studio" && (action==="export" || page!=="arrangement")} />;
}

export function PitchViewButton({view,select}: {view:"pitch"|"wave"; select?:()=>void}) {
  const active = useStore(studio,state=>state.pitchView===view);
  return <WorkspaceButton id={`${view}ViewBtn`} className={active?"active":undefined} type="button" aria-pressed={active}
    onClick={select}>{view==="pitch"?"音高":"波形"}</WorkspaceButton>;
}

export function ScaleSnapButton({toggle}: {toggle?:()=>void}) {
  const active = useStore(studio,state=>state.scaleSnap);
  return <WorkspaceButton className={`scale-snap-toggle${active?" active":""}`} id="scaleSnapBtn" type="button" aria-pressed={active}
    title="可选：把识别结果修正为调内音；默认保留半音" onClick={toggle}><i />识别调内音</WorkspaceButton>;
}

const knobs = {
  attack:[5,1200,28], decay:[20,2000,260], sustain:[5,100,42], release:[80,3500,700],
  brightness:[300,9000,2800], space:[0,100,18], drive:[0,100,12],
} as const;
export type LabParameter = keyof typeof knobs;
const lab = createStore(()=>({
  params:{} as Partial<Record<LabParameter,number>>,name:"夜航电吉他",meta:"ELECTRIC · WARM DRIVE",
  instrument:"",presetId:"",labBuiltinSelection:"",labDx7Selection:"",labPresetSelection:"",labInstrumentCount:"",labChordName:"",
  rack:"builtin", query:"", family:"all", dx7Bank:"", dx7Query:"", chord:"",
  keyboardInset:0, tonic:"0", mode:"major", octave:"4", keyOptions:[] as {value:string;label:string}[], octaveOptions:[] as {value:string;label:string}[],
  sounding:new Map<number,Set<string>>(),labDrums:false,labChordAvailable:false,hasPatches:false,dx7Ready:false,dx7Count:"",
}));
export const setLabControls = lab.setState;
export const getLabControls = lab.getState;

export function LabDrawer({drawer,...props}:ComponentPropsWithoutRef<"details">&{drawer:string}) {
  const open=useLabControls(state=>state.rack===drawer);
  return <details {...props} className="lab-rack-drawer" open={open} onToggle={event=>{
    if(event.currentTarget.open)lab.setState({rack:drawer});
    else if(lab.getState().rack===drawer)lab.setState({rack:""});
  }} />;
}
export function setLabSounding(midi:number,voice:string,playing:boolean) {
  const notes=new Map(lab.getState().sounding);
  const voices=new Set(notes.get(midi));
  if(playing)voices.add(voice);
  else voices.delete(voice);
  if(voices.size)notes.set(midi,voices);
  else notes.delete(midi);
  lab.setState({sounding:notes});
}
export function clearLabSounding() { lab.setState({sounding:new Map()}); }
export const useLabControls=<T,>(select:(state:ReturnType<typeof lab.getState>)=>T)=>useStore(lab,select);

type LabLabelField="labBuiltinSelection"|"labDx7Selection"|"labPresetSelection"|"labInstrumentCount"|"labChordName";
export function LabControlLabel({field,output}:{field:LabLabelField;output?:boolean}) {
  const value=useLabControls(state=>state[field]);
  return output?<output id={field} role={field==="labInstrumentCount"?"status":undefined}>{value}</output>:
    <span id={field}>{value}</span>;
}

export function formatLabValue(key: string, value: number | string) {
  const number = Number(value);
  if (key==="brightness") return number>=1000?`${(number/1000).toFixed(1)} kHz`:`${Math.round(number)} Hz`;
  return `${Math.round(number)}${key==="sustain"||key==="space"||key==="drive"?"%":" ms"}`;
}

export function LabRange({parameter,change}: {
  parameter:LabParameter; change?:(parameter:LabParameter,value:string)=>void;
}) {
  const [min,max,initial]=knobs[parameter];
  const value=useStore(lab,state=>state.params[parameter]??initial);
  return <input id={`${parameter}Control`} type="range" min={min} max={max} value={value}
    style={{"--range-value":`${(value-min)/(max-min)*100}%`} as CSSProperties}
    onInput={event=>change?.(parameter,event.currentTarget.value)} />;
}

export function LabValue({parameter}: {parameter:LabParameter}) {
  const value=useStore(lab,state=>state.params[parameter]??knobs[parameter][2]);
  return <output id={`${parameter}Value`}>{formatLabValue(parameter,value)}</output>;
}

export function LabPresetLabel() {
  const {name,meta}=useStore(lab);
  return <><span id="labPresetName">{name}</span><small id="labPresetMeta">{meta}</small></>;
}
