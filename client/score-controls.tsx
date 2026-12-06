import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

const roots=new WeakMap<HTMLElement,ReturnType<typeof createRoot>>();
function set(host:HTMLElement,view:React.ReactNode){
 let root=roots.get(host);
 if(!root){root=createRoot(host);roots.set(host,root);}
 flushSync(()=>root.render(view));
}
export function mountScoreTransport(primary:HTMLElement,notation:HTMLElement,actions:{play:()=>void;stop:()=>void;metronome:()=>void}) {
 let previous='';
 return (m:{playing:boolean;canPlay:boolean;canStop:boolean;metronome:boolean;playable:boolean})=>{
  const next=JSON.stringify(m);
  if(previous===next)return;
  previous=next;
  for(const [host,prefix] of [[primary,'score'],[notation,'scoreNotation']] as const){
   set(host,<><button id={prefix+'Play'} type="button" className="score-primary" disabled={!m.canPlay} onClick={actions.play}>{m.playing?'暂停':'播放'}</button>
    <button id={prefix+'Stop'} type="button" disabled={!m.canStop} onClick={actions.stop}>停止</button>
    {prefix==='scoreNotation'&&<button id="scoreNotationMetronome" type="button" disabled={!m.playable} aria-pressed={m.metronome} onClick={actions.metronome}>{m.metronome?'关闭节拍器':'节拍器'}</button>}
   </>);
  }
 };
}
export function mountScoreWriterControls(host:HTMLElement,formats:HTMLElement,record:()=>void,changeFormat:(format:'staff'|'numbered')=>void) {
 return (taking:boolean,format:string)=>{
  set(host,<button id="scoreWritingRecord" type="button" aria-pressed={taking} onClick={record}>{taking?'■ 停止录制':'● 实时录制'}</button>);
  set(formats,<><button id="scoreStaffFormat" type="button" aria-pressed={format==='staff'} onClick={()=>changeFormat('staff')}>五线谱</button>
   <button id="scoreNumberedFormat" type="button" aria-pressed={format==='numbered'} onClick={()=>changeFormat('numbered')}>简谱</button></>);
 };
}
export function mountScoreRecognition(host:HTMLElement,recognize:()=>void,cancel:()=>void,audio=false) {
 return ({busy,message,failed}:{busy:boolean;message:string;failed:boolean})=>set(host,<>
  <button type="button" className="score-primary" id={audio?"scoreAudioRecognize":"scoreRecognize"} disabled={busy} onClick={recognize}>{failed?'重新识别':audio?'识别音符':'识别当前页'}</button>
  {busy&&<button type="button" onClick={cancel}>取消识别</button>}
  <p id={audio?"scoreAudioRecognitionStatus":"scoreRecognitionStatus"} role="status" hidden={!message} data-error={failed?'':undefined}>{message}</p>
 </>);
}


type Command={id:string;label:string;run:()=>void;disabled?:boolean;hidden?:boolean};
export function mountScoreCommand(host:HTMLElement,command:Command) {
 set(host,<button id={command.id} type="button" disabled={command.disabled} hidden={command.hidden} onClick={command.run}>{command.label}</button>);
}

type Preference='scoreInstrument'|'scoreRate'|'scoreTranspose';
export function mountScorePreferences(host:HTMLElement,change:(field:Preference)=>void) {
 set(host,<>
  <label><input id="scoreLoop" type="checkbox"/> 循环</label>
  <label>乐器 <select id="scoreInstrument" onChange={()=>change('scoreInstrument')}>
   <option value="piano">三角钢琴</option><option value="brightpiano">明亮钢琴</option><option value="warmpiano">柔和钢琴</option><option value="electric">电吉他</option><option value="bass">电贝斯</option>
  </select></label>
  <label>速度 <select id="scoreRate" defaultValue="1" onChange={()=>change('scoreRate')}>
   <option value=".5">50%</option><option value=".75">75%</option><option value="1">100%</option><option value="1.25">125%</option><option value="1.5">150%</option>
  </select></label>
  <label>移调 <input id="scoreTranspose" type="number" min="-12" max="12" step="1" defaultValue="0" aria-label="移调半音数" onBlur={()=>change('scoreTranspose')} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>
 </>);
}
export function mountScoreWritingActions(host:HTMLElement,actions:{rest:()=>void;clear:()=>void;undo:()=>void}) {
 return (m:{position:string;recording:boolean;canUndo:boolean;canClear:boolean;cleared:boolean})=>set(host,<>
  <button id="scoreWritingRest" type="button" disabled={m.recording} onClick={actions.rest}>录入休止符</button>
  <button id="scoreWritingUndo" type="button" disabled={!m.canUndo} onClick={actions.undo}>{m.cleared?'撤销删除':'撤销录入'}</button>
  <button id="scoreWritingClear" type="button" disabled={!m.canClear} onClick={actions.clear}>删除全曲</button>
  <output id="scoreWritingPosition" aria-live="polite">{m.position}</output>
 </>);
}

export function mountScoreWritingFields(host:HTMLElement,actions:{metadata:()=>void;key:()=>void;position:()=>void;meter:()=>void}) {
 set(host,<>
        <label>谱名 <input id="scoreWritingTitle" onBlur={actions.metadata} maxLength={100} defaultValue="未命名钢琴谱" /></label>
        <label>作曲人 <input id="scoreWritingComposer" onBlur={actions.metadata} maxLength={100} placeholder="可选" /></label>
        <label>作词人 <input id="scoreWritingLyricist" onBlur={actions.metadata} maxLength={100} placeholder="可选" /></label>
        <label>表情术语 <input id="scoreWritingExpression" onBlur={actions.metadata} maxLength={40} placeholder="如：欢快地" /></label>
        <label>调号 <select id="scoreWritingKey" onChange={actions.key}></select></label>
        <label>谱表 <select id="scoreWritingHand" onChange={actions.position}><option value="right">右手 · 高音谱表</option><option value="left">左手 · 低音谱表</option></select></label>
        <label>拍号 <input id="scoreWritingBeats" onBlur={actions.meter} type="number" min="1" max="16" defaultValue="4" aria-label="每小节拍数" /> / <select id="scoreWritingUnit" onChange={actions.meter} aria-label="拍号分母" defaultValue="4"><option>2</option><option>4</option><option>8</option><option>16</option></select></label>
        <label>速度 <input id="scoreWritingTempo" onBlur={actions.meter} type="number" min="30" max="300" defaultValue="96" aria-label="速度 BPM，以四分音符为单位" /> BPM</label>
        <label>时值 <select id="scoreWritingLength" onChange={actions.position} defaultValue="4"><option value="16">全音符</option><option value="8">二分音符</option><option value="4">四分音符</option><option value="2">八分音符</option><option value="1">十六分音符</option><option value=".5">三十二分音符</option></select></label>
 </>);
}

export function mountScoreMode(host:HTMLElement,metroHost:HTMLElement,actions:{write:()=>void;metro:()=>void}) {
 return (writing:boolean,metronome:boolean)=>{
  set(host,<button id="scoreWrite" type="button" className="score-primary" aria-pressed={writing} onClick={actions.write}>{writing?'返回原谱':'写乐谱'}</button>);
  set(metroHost,<button id="scoreMetronome" type="button" aria-pressed={metronome} onClick={actions.metro}>节拍器</button>);
 };
}
