import { WorkspaceButton } from "./workspace-command";
import { createStore, useStore } from "zustand";
import type { ComponentPropsWithoutRef } from "react";

const emptyAnalysis={
  headerKey:"等待哼唱",headerKeyNote:"音高识别后自动填入",confidenceAngle:0,
  keyName:"—",scaleName:"调性与音阶将在这里出现",keyFriendly:"唱得越稳定，识别越准确",
  noteCount:"0",rangeStat:"—",confidenceStat:"—",keyConfidenceLabel:"可信度",relatedKey:"等待旋律",
  analysisStatus:"等待分析",analysisReady:false,harmonyVisible:false,
};

const capture=createStore(()=>({
  devices:[] as Array<{id:string;label:string}>,audioDevice:"",meter:0,meterPhase:0,
  stageStateText:"准备录音",stageDetail:"尚无旋律片段",recordLabel:"点击开始哼唱",recordTime:"00:00.0",
  noteName:"—",noteOctave:"",noteCents:"等待音高",sourceFileName:"我的哼唱",sourceFileMeta:"已准备好",
  ...emptyAnalysis,durationLabel:"00:08",playLabel:"试听旋律",playSubLabel:"先录入一段哼唱",
  instrumentName:"当前音色",instrumentEmpty:false,
  sampleVisible:true,sampleTitle:"Grand Piano · 三角钢琴",sampleInfo:"正在准备钢琴采样…",
  sampleDetail:"真实琴槌起音、琴弦共鸣与自然余韵",sampleCredit:"采样：Alexander Holm / Salamander · CC BY 3.0",
  sampleCreditUrl:"samples/grand-piano/ATTRIBUTION.txt",sampleButton:"▶ 试听 Grand Piano",sampleBusy:false,
  captureRecording:false,liveVisible:false,sourceVisible:false,analysisStep:0,
  activePitch:null as null|number,audition:"",editingPitch:false,drawingPitch:false,draggingPitch:false,canvasEmpty:true,canPlay:false,melodyPlaying:false,recordDisabled:false,uploadDisabled:false,loopEnabled:false,
}));
export const setStudioCapture=capture.setState;
let auditionTimer:ReturnType<typeof setTimeout>|undefined;
export function setStudioAudition(degree:number,chord:boolean) {
  clearTimeout(auditionTimer);
  capture.setState({audition:(chord?"chord:":"note:")+degree});
  auditionTimer=setTimeout(()=>capture.setState({audition:""}),650);
}
export const resetStudioAnalysis=()=>capture.setState(emptyAnalysis);
export const useStudioCapture=<T,>(select:(state:ReturnType<typeof capture.getState>)=>T)=>useStore(capture,select);
type CaptureState=ReturnType<typeof capture.getState>;
type TextField={ [Field in keyof CaptureState]: CaptureState[Field] extends string ? Field : never }[keyof CaptureState];

export function StudioText({field,tag:Tag="span",className,live}: {
  field:TextField;tag?:"span"|"strong"|"small";className?:string;live?:"polite";
}) {
  return <Tag id={field} className={className} aria-live={live}>{useStudioCapture(state=>state[field])}</Tag>;
}

export function StudioConfidenceDial() {
  const angle=useStudioCapture(state=>state.confidenceAngle);
  return <i id="keyConfidenceDial" aria-hidden="true"
    style={{background:`conic-gradient(var(--accent) ${angle}deg, rgba(18, 22, 21, 0.1) 0deg)`}} />;
}

export function StudioProcessingSteps() {
  const step=useStudioCapture(state=>state.analysisStep);
  return <ol className="processing-steps" id="processingSteps">
    {["收集声音","追踪音高","识别调性"].map((label,index)=>
      <li className={index<step?"done":index===step?"active":undefined} key={label}>
        <i /><span>{label}</span><b>0{index+1}</b>
      </li>
    )}
  </ol>;
}

export function StudioCaptureButton({kind,className,...props}: ComponentPropsWithoutRef<"button"> & {
  kind:"play"|"record"|"upload"|"loop";
}) {
  const view=useStore(capture);
  const recording=kind==="record"&&view.captureRecording;
  const playing=kind==="play"&&view.melodyPlaying;
  const label=kind==="record"?recording?"停止录音":"开始录音":
    kind==="play"?playing?"暂停旋律":"播放旋律":undefined;
  const disabled=kind==="record"?view.recordDisabled:kind==="upload"?view.uploadDisabled:
    kind==="play"?!view.canPlay:false;
  return <WorkspaceButton {...props} id={`${kind}Btn`} type="button" disabled={disabled} aria-label={label}
    aria-pressed={kind==="loop"?view.loopEnabled:undefined}
    className={`${className}${recording?" is-recording":playing?" is-playing":""}`} />;
}

export const getStudioAudioDevice=()=>capture.getState().audioDevice;
export function StudioAudioDevice() {
  const devices=useStudioCapture(state=>state.devices);
  const device=useStudioCapture(state=>state.audioDevice);
  return <select id="studioAudioInput" value={device} onChange={event=>capture.setState({audioDevice:event.currentTarget.value})}>
    <option value="">系统默认输入</option>
    {devices.map(({id,label})=><option key={id} value={id}>{label}</option>)}
  </select>;
}

const meterBars=Array.from({length:24},(_,index)=>index);
export function StudioLevelMeter() {
  const meter=useStudioCapture(state=>state.meter);
  const phase=useStudioCapture(state=>state.meterPhase);
  const recording=useStudioCapture(state=>state.captureRecording);
  return <div className="level-meter" id="levelMeter" aria-hidden="true">
    {meterBars.map(index=>{
      const energy=meter*(0.4+Math.abs(Math.sin(index*1.47+phase))*0.8);
      const background=energy>0.65?"var(--ui-accent-hover)":energy>0.2?"var(--ui-accent)":"var(--ui-line)";
      return <i key={index} style={{height:recording?3+energy*15:3,background}} />;
    })}
  </div>;
}
