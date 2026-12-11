import { WorkspaceButton } from "./workspace-command";
import { renderWorkspaceControl as set } from "./workspace-react";
import { flushSync } from 'react-dom';
import { ScoreInput,ScoreSelect,getScoreSettings,setScoreSettings,stylePrintedScore } from "./score-settings";
import { setScorePresentation,useScorePresentation,setScoreGeometry } from './score-presentation';
export { setScorePresentation,getScoreSettings,setScoreSettings,stylePrintedScore };
export function updateScoreGeometry(next:Parameters<typeof setScoreGeometry>[0]){flushSync(()=>setScoreGeometry(next));}
export function showScoreNotation(renderedFormat:null|'numbered'|'staff') {
 flushSync(()=>setScorePresentation({renderedFormat}));
}

export function mountScoreTransport(primary:HTMLElement,notation:HTMLElement,actions:{play:()=>void;stop:()=>void;metronome:()=>void}) {
 let previous='';
 return (m:{playing:boolean;canPlay:boolean;canStop:boolean;metronome:boolean;playable:boolean})=>{
  const next=JSON.stringify(m);
  if(previous===next)return;
  previous=next;
  for(const [host,prefix] of [[primary,'score'],[notation,'scoreNotation']] as const){
   set(host,<><WorkspaceButton id={prefix+'Play'} type="button" className="score-primary" disabled={!m.canPlay} onClick={actions.play}>{m.playing?'暂停':'播放'}</WorkspaceButton>
    <WorkspaceButton id={prefix+'Stop'} type="button" disabled={!m.canStop} onClick={actions.stop}>停止</WorkspaceButton>
    {prefix==='scoreNotation'&&<button id="scoreNotationMetronome" type="button" disabled={!m.playable} aria-pressed={m.metronome} onClick={actions.metronome}>{m.metronome?'关闭节拍器':'节拍器'}</button>}
   </>);
  }
 };
}
export function mountScoreWriterControls(host:HTMLElement,formats:HTMLElement,record:()=>void,changeFormat:(format:'staff'|'numbered')=>void) {
 return (taking:boolean,format:string)=>{
  set(host,<WorkspaceButton id="scoreWritingRecord" type="button" aria-pressed={taking} onClick={record}>{taking?'■ 停止录制':'● 实时录制'}</WorkspaceButton>);
  set(formats,<><WorkspaceButton id="scoreStaffFormat" type="button" aria-pressed={format==='staff'} onClick={()=>changeFormat('staff')}>五线谱</WorkspaceButton>
   <WorkspaceButton id="scoreNumberedFormat" type="button" aria-pressed={format==='numbered'} onClick={()=>changeFormat('numbered')}>简谱</WorkspaceButton></>);
 };
}
export function mountScoreRecognition(host:HTMLElement,recognize:()=>void,cancel:()=>void,audio=false) {
 return ({busy,message,failed}:{busy:boolean;message:string;failed:boolean})=>set(host,<>
  <WorkspaceButton type="button" className="score-primary" id={audio?"scoreAudioRecognize":"scoreRecognize"} disabled={busy} onClick={recognize}>{failed?'重新识别':audio?'识别音符':'识别当前页'}</WorkspaceButton>
  {busy&&<button type="button" onClick={cancel}>取消识别</button>}
  <p id={audio?"scoreAudioRecognitionStatus":"scoreRecognitionStatus"} role="status" hidden={!message} data-error={failed?'':undefined}>{message}</p>
 </>);
}


type Command={id:string;label:string;run:()=>void;disabled?:boolean;hidden?:boolean};
export function mountScoreCommand(host:HTMLElement,command:Command) {
 set(host,<WorkspaceButton id={command.id} type="button" disabled={command.disabled} hidden={command.hidden} onClick={command.run}>{command.label}</WorkspaceButton>);
}

type DocumentCommand=Command & {id:"scoreImport"|"scoreXmlExport"|"scorePrint"|"scoreMidi"|"scoreAttach"};
function ScoreDocumentCommand({command}: {command:DocumentCommand}) {
 const {id,label,run}=command;
 const {available,canExportAudio,canExportScore,file}=useScorePresentation(state=>state);
 const attach=id==="scoreAttach";
 const disabled=attach?false:id==="scoreImport"||id==="scoreMidi"?!canExportAudio:!canExportScore;
 const hidden=attach?file?.type!=="image"&&file?.type!=="pdf":id==="scoreImport"&&!available;
 return <WorkspaceButton id={id} type="button" disabled={disabled} hidden={hidden} onClick={run}>{label}</WorkspaceButton>;
}
export function mountScoreDocumentCommand(host:HTMLElement,command:DocumentCommand) {
 set(host,<ScoreDocumentCommand command={command} />);
}

function ScoreWriterInstrument({change}:{change:()=>void}) {
 const disabled=useScorePresentation(state=>state.writingRecording);
 return <ScoreSelect field="scoreInstrument" disabled={disabled} change={change}>
   <option value="piano">三角钢琴</option><option value="brightpiano">明亮钢琴</option><option value="warmpiano">柔和钢琴</option><option value="electric">电吉他</option><option value="bass">电贝斯</option>
 </ScoreSelect>;
}

type Preference='scoreInstrument'|'scoreRate'|'scoreTranspose';
export function mountScorePreferences(host:HTMLElement,change:(field:Preference)=>void) {
 set(host,<>
  <label><ScoreInput field="scoreLoop" type="checkbox"/> 循环</label>
  <label>乐器 <ScoreWriterInstrument change={()=>change('scoreInstrument')} /></label>
  <label>速度 <ScoreSelect field="scoreRate" change={()=>change('scoreRate')}>
   <option value=".5">50%</option><option value=".75">75%</option><option value="1">100%</option><option value="1.25">125%</option><option value="1.5">150%</option>
  </ScoreSelect></label>
  <label>移调 <ScoreInput field="scoreTranspose" type="number" min="-12" max="12" step="1" aria-label="移调半音数" commit={()=>change('scoreTranspose')} /></label>
 </>);
}
export function mountScoreWritingActions(host:HTMLElement,actions:{rest:()=>void;clear:()=>void;undo:()=>void}) {
 return (m:{position:string;recording:boolean;canUndo:boolean;canClear:boolean;cleared:boolean})=>set(host,<>
  <WorkspaceButton id="scoreWritingRest" type="button" disabled={m.recording} onClick={actions.rest}>录入休止符</WorkspaceButton>
  <WorkspaceButton id="scoreWritingUndo" type="button" disabled={!m.canUndo} onClick={actions.undo}>{m.cleared?'撤销删除':'撤销录入'}</WorkspaceButton>
  <WorkspaceButton id="scoreWritingClear" type="button" disabled={!m.canClear} onClick={actions.clear}>删除全曲</WorkspaceButton>
  <output id="scoreWritingPosition" aria-live="polite">{m.position}</output>
 </>);
}

type WritingActions={metadata:()=>void;key:()=>void;position:()=>void;meter:()=>void;keys:{name:string;mode:string}[]};
export function mountScoreWritingFields(host:HTMLElement,actions:WritingActions) {
 set(host,<ScoreWritingFields actions={actions} />);
}

function ScoreWritingFields({actions}:{actions:WritingActions}) {
 const disabled=useScorePresentation(state=>state.writingRecording);
 return <>
        <label>谱名 <ScoreInput disabled={disabled} field="scoreWritingTitle" commit={actions.metadata} maxLength={100} /></label>
        <label>作曲人 <ScoreInput disabled={disabled} field="scoreWritingComposer" commit={actions.metadata} maxLength={100} placeholder="可选" /></label>
        <label>作词人 <ScoreInput disabled={disabled} field="scoreWritingLyricist" commit={actions.metadata} maxLength={100} placeholder="可选" /></label>
        <label>表情术语 <ScoreInput disabled={disabled} field="scoreWritingExpression" commit={actions.metadata} maxLength={40} placeholder="如：欢快地" /></label>
        <label>调号 <ScoreSelect disabled={disabled} field="scoreWritingKey" change={actions.key}>{actions.keys.map((key,index)=><option key={index} value={index}>{key.name.replace("b","♭").replace("#","♯")+(key.mode==="minor"?" 小调":" 大调")}</option>)}</ScoreSelect></label>
        <label>谱表 <ScoreSelect disabled={disabled} field="scoreWritingHand" change={actions.position}><option value="right">右手 · 高音谱表</option><option value="left">左手 · 低音谱表</option></ScoreSelect></label>
        <label>拍号 <ScoreInput disabled={disabled} field="scoreWritingBeats" commit={actions.meter} type="number" min="1" max="16" aria-label="每小节拍数" /> / <ScoreSelect disabled={disabled} field="scoreWritingUnit" change={actions.meter} aria-label="拍号分母"><option>2</option><option>4</option><option>8</option><option>16</option></ScoreSelect></label>
        <label>速度 <ScoreInput disabled={disabled} field="scoreWritingTempo" commit={actions.meter} type="number" min="30" max="300" aria-label="速度 BPM，以四分音符为单位" /> BPM</label>
        <label>时值 <ScoreSelect disabled={disabled} field="scoreWritingLength" change={actions.position}><option value="16">全音符</option><option value="8">二分音符</option><option value="4">四分音符</option><option value="2">八分音符</option><option value="1">十六分音符</option><option value=".5">三十二分音符</option></ScoreSelect></label>
 </>;
}

export function mountScoreMode(host:HTMLElement,metroHost:HTMLElement,actions:{write:()=>void;metro:()=>void}) {
 return (writing:boolean,metronome:boolean)=>{
  set(host,<WorkspaceButton id="scoreWrite" type="button" className="score-primary" aria-pressed={writing} onClick={actions.write}>{writing?'返回原谱':'写乐谱'}</WorkspaceButton>);
  set(metroHost,<WorkspaceButton id="scoreMetronome" type="button" aria-pressed={metronome} onClick={actions.metro}>节拍器</WorkspaceButton>);
 };
}
