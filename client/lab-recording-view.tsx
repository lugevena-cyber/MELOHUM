import { WorkspaceButton, WorkspaceLink } from "./workspace-command";
import { createStore,useStore } from "zustand";

const recording=createStore(()=>({
  active:false,busy:false,saving:false,status:"",url:"",name:"",download:"",hasMidi:false,
  saved:false,canSave:false,
}));
export const setLabRecordingView=recording.setState;

type Actions={
  labRecordButton?:()=>void;labSaveRecording?:()=>void;labDownloadMidi?:()=>void;
  labDiscardRecording?:()=>void;labRecordingName?:(name:string)=>void;
};
export function LabRecordingControls({actions}: {actions:Actions}) {
  const view=useStore(recording);
  return <>
    <label className="lab-recording-name" id="labRecordingNameField" hidden={!view.url}>
      录音名称 <input id="labRecordingName" type="text" maxLength={60} autoComplete="off" value={view.name}
        onChange={event=>actions.labRecordingName?.(event.currentTarget.value)} />
    </label>
    <div className="lab-recording-actions">
      <WorkspaceButton className="solid-action" type="button" id="labRecordButton" aria-pressed={view.active}
        disabled={view.busy||view.saving} onClick={actions.labRecordButton}>{view.active?"停止录音":"开始录音"}</WorkspaceButton>
      <WorkspaceButton className="outline-action" type="button" id="labSaveRecording" hidden={!view.canSave}
        disabled={view.saving} onClick={actions.labSaveRecording}>{view.saved?"保存新名称":"保存到编曲素材库"}</WorkspaceButton>
      <WorkspaceLink className="outline-action" id="labDownloadRecording" hidden={!view.url}
        href={view.url||undefined} download={view.download||undefined}>下载录音</WorkspaceLink>
      <button className="outline-action" type="button" id="labDiscardRecording" hidden={!view.url}
        disabled={view.saving} onClick={actions.labDiscardRecording}>清除录音预览</button>
      <WorkspaceButton className="outline-action" type="button" id="labDownloadMidi" hidden={!view.hasMidi} onClick={actions.labDownloadMidi}>下载 MIDI</WorkspaceButton>
    </div>
    <audio id="labRecordingPlayer" aria-label="试听即兴录音" controls hidden={!view.url} src={view.url||undefined} />
    <output id="labRecordingStatus" role="status">{view.status}</output>
  </>;
}
