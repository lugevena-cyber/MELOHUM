import { createStore, useStore } from "zustand";
import { Fragment } from "react";

const presentation=createStore(()=>({
  writing:false, writingRecording:false, numbered:false, position:"", status:"",
  empty:"打开 MusicXML 即可显示五线谱。", available:false,
  canUndo:false,canRedo:false,notationTools:false,canExportAudio:false,canExportScore:false,
  renderedFormat:null as null|"numbered"|"staff",canCorrectPitch:false,showManualTempo:false,keyboardRange:"",keyboardLow:48,
  geometry:{sourceWidth:0,notationWidth:0,notationZoom:1},
  file:null as null | {type:string;url:string;name:string;text:string;info:[string,string][]},canvasReady:false,
}));
export const setScorePresentation=presentation.setState;
export function setScoreGeometry(next:Partial<ReturnType<typeof presentation.getState>["geometry"]>){
  presentation.setState(state=>({geometry:{...state.geometry,...next}}));
}
export const useScorePresentation=<T,>(select:(state:ReturnType<typeof presentation.getState>)=>T)=>useStore(presentation,select);

export function ScorePosition() {
  return <output id="scorePosition" aria-label="播放进度">{useScorePresentation(state=>state.position)}</output>;
}

export function ScoreOctaveButton({delta,change}:{delta:-12|12;change?:(delta:number)=>void}) {
  const lower=delta<0;
  const disabled=useScorePresentation(state=>lower?state.keyboardLow<=12:state.keyboardLow>=84);
  return <button id={lower?"scoreKeyboardLower":"scoreKeyboardRaise"} type="button"
    aria-label={lower?"键盘降低八度":"键盘升高八度"} disabled={disabled}
    onClick={()=>change?.(delta)}>{lower?"− 八度":"＋ 八度"}</button>;
}

export function ScoreNotice({notation}: {notation?:boolean}) {
  const status=useScorePresentation(state=>state.status);
  return <p id={notation?"scoreNotationStatus":"scorePlaybackStatus"} role="status" hidden={!status}>{status}</p>;
}

export function ScoreEmpty() {
  const empty=useScorePresentation(state=>state.empty);
  return <p id="scoreDigitalEmpty" role="status" hidden={!empty}>{empty}</p>;
}

export function ScoreHistoryButton({redo,run}: {redo:boolean;run?:()=>void}) {
  const canStep=useScorePresentation(state=>redo?state.canRedo:state.canUndo);
  const writing=useScorePresentation(state=>state.writing);
  return <button id={redo?"scoreNotationRedo":"scoreNotationUndo"} type="button" hidden={writing}
    disabled={!canStep} onClick={run}>{redo?"重做":"撤销"}</button>;
}

export function ScoreFileDetails() {
  const file=useScorePresentation(state=>state.file);
  return <details id="scoreFileInfo" className="score-meta" hidden={!file}>
    <summary>文件信息</summary>
    <div className="score-info">
      <dl id="scoreInfo" hidden={!file}>{file?.info.map(([label,value],index)=>(
        <Fragment key={index}><dt>{label}</dt><dd>{value}</dd></Fragment>
      ))}</dl>
      <a id="scoreDownload" className="score-secondary" hidden={!file} href={file?.url} download={file?.name}>下载原文件</a>
    </div>
  </details>;
}

export function ScoreSourcePreview() {
  const file=useScorePresentation(state=>state.file);
  const ready=useScorePresentation(state=>state.canvasReady);
  const width=useScorePresentation(state=>state.geometry.sourceWidth);
  const style={width:width?width+"px":undefined};
  return <>
    <p id="scoreEmpty" hidden={Boolean(file&&file.type!=="midi")}>{file?"原始 MIDI 可从文件信息中下载。":
      "支持图片、PDF、MusicXML、MIDI 和音频文件，单个文件最多 25 MB。"}</p>
    <audio id="scoreOriginalAudio" controls preload="metadata" hidden={file?.type!=="audio"} src={file?.type==="audio"?file.url:undefined} />
    <img id="scoreImage" style={style} alt="上传的原始乐谱" hidden={file?.type!=="image"} src={file?.type==="image"?file.url:undefined} />
    <canvas id="scoreCanvas" style={style} aria-label="原始 PDF 乐谱" hidden={file?.type!=="pdf"||!ready} />
    <pre id="scoreXml" aria-label="MusicXML 原文预览" hidden={file?.type!=="xml"}>{file?.type==="xml"?file.text:""}</pre>
  </>;
}
