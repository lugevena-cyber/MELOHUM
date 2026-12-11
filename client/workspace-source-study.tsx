import {useLayoutEffect,useRef} from "react";
import {createStore,useStore} from "zustand";
import {useWorkspacePage} from "./workspace-location";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import { SourceLibraryStatus,SourceScoreActions,SourceScoreSummary,useSourceFeedback } from "./source-feedback";

type StudyActions = {
  load(): void;
  prev(): void;
  next(): void;
  original(): void;
  play(instrument: string): void;
  stop(): void;
};

export function mountSongStudy(panel: HTMLElement, actions: StudyActions) {
  const root = createRoot(panel);
  flushSync(()=>root.render(<SongStudy actions={actions} />));
}

function SongStudy({actions}:{actions:StudyActions}) {
  const locked=useSourceFeedback(state=>state.studyLocked);
  const status=useSourceFeedback(state=>state.studyStatus);
  const max=useSourceFeedback(state=>state.studyMax);
  return <>
<p className="eyebrow">SONG STUDY / 歌曲研习</p><h2>Hong Kong · 看见旋律</h2><p>中高声部与低音的音高候选来自整首混音，尚未分离人声；它们不是已确认的主唱谱或原曲分轨。下方乐器用于换音色试听。</p><div className="song-study-controls"><label>起点（秒）<input disabled={locked} max={max} id="studyStart" type="number" min="0" step="1" defaultValue="0" /></label><label>片段长度<select disabled={locked} id="studyLength" onChange={actions.load}><option value="20">20 秒</option><option value="10">10 秒</option><option value="40">40 秒</option></select></label><label>查看声部<select disabled={locked} id="studyLayer" onChange={actions.load}><option value="melody">中高声部候选</option><option value="bass">低音候选</option></select></label><button disabled={locked} id="studyPrev" onClick={actions.prev} type="button">← 上一段</button><button disabled={locked} id="studyNext" onClick={actions.next} type="button">下一段 →</button><button disabled={locked} id="studyLoad" onClick={actions.load} type="button">载入片段</button></div><div className="song-study-controls"><button disabled={locked} id="studyOriginal" onClick={actions.original} type="button">▶ 原曲片段 / 暂停</button><button disabled={locked} type="button" data-study-instrument="piano" onClick={() => actions.play("piano")}>▶ 钢琴试听</button><button disabled={locked} type="button" data-study-instrument="electric" onClick={() => actions.play("electric")}>▶ 电吉他试听</button><button disabled={locked} type="button" data-study-instrument="bass" onClick={() => actions.play("bass")}>▶ 贝斯试听</button><button disabled={locked} id="studyStop" onClick={actions.stop} type="button">停止</button></div><output id="studyStatus" aria-live="polite">{status}</output><p className="song-study-help">横轴是当前片段内的时间，纵轴是音高；音符可拖动、增删。调性为片段参考；编辑默认遵循当前调式，可切换主音和调式。切换片段会暂存本页的音符修改；需要长期保留时，请用“存入素材库”。</p>
    <span id="stemStudyLinkHost" style={{display:"contents"}} />
  </>;
}

type SourceCard = {id:string; name:string; detail:string; voice:string; sample?:unknown; sampleInfo:string};
type SourceActions = {
  audition(id:string):void;
  view(voice:string,category:string|null):void;
  studio(voice:string):void;
  lab(voice:string):void;
  track(voice:string):void;
  stop():void;
  open(opener:HTMLElement):void;
  close():void;
  choose(voice:string):void;
  windowChanged():void;
  move(delta:number):void;
  playOriginal():void;
  playNotes():void;
  addNotes():void;
};

export function mountSourceLibrary(
  panel:HTMLElement, cards:SourceCard[], labels:Record<string,string>, initialVoice:string,
  duration:number, actions:SourceActions,
) {
  const view=createStore(()=>({voice:initialVoice,from:0,duration:4,follow:true,open:false}));
  let opener:HTMLElement|null=null;
  const root=createRoot(panel);
  function SourceLibrary(){
   const model=useStore(view),page=useWorkspacePage();
   const dialog=useRef<HTMLDialogElement>(null);
   useLayoutEffect(()=>{
    const element=dialog.current;
    if(model.open&&page==="sounds"&&!element?.open)element?.showModal();
    if((!model.open||page!=="sounds")&&element?.open)element.close();
   },[model.open,page]);
   return <>
<div className="source-library-heading"><div><p className="eyebrow">SOURCE INSTRUMENTS / 原曲乐器库</p><h2>Hong Kong 采样与声部音符</h2><p>以下是从 AI 分离声部截取的原声音色片段，可试听、弹奏和录入新轨。图标按实际乐器造型绘制；无法据此确认原曲乐器型号、指弹/拨片奏法或效果器链。</p></div><button type="button" id="sourceLibraryStop" onClick={actions.stop}>停止试听</button></div><div className="source-tone-grid">{cards.map(card=>(
      <article className="source-tone-card" key={card.id}><div>
        <small>{card.voice==="drums"?"DRUM CANDIDATE":"PITCHED SOURCE"}</small>
        <h3>{card.name}</h3><p>{card.detail}</p><p className="source-tone-meta">{card.sampleInfo}</p>
        <div className="source-tone-actions">
          <button type="button" data-source-audition={card.id} disabled={!card.sample} onClick={()=>actions.audition(card.id)}>▶ 原音色</button>
          <button type="button" data-source-view={card.voice} data-source-category={card.voice==="drums"?card.id:""}
            onClick={()=>actions.view(card.voice,card.voice==="drums"?card.id:null)}>{card.voice==="drums"?"看鼓点":"看音符"}</button>
          <button type="button" data-source-studio={card.voice} onClick={()=>actions.studio(card.voice)}>创作台</button>
          <button type="button" data-source-lab={card.voice} onClick={()=>actions.lab(card.voice)}>实验室调整</button>
          <button type="button" data-source-track={card.voice} onClick={()=>actions.track(card.voice)}>＋ 采样音色轨</button>
        </div>
      </div></article>
    ))}</div><SourceLibraryStatus /><button type="button" id="sourceScoreOpen" onClick={event=>actions.open(event.currentTarget)}>打开声部钢琴卷帘</button><dialog ref={dialog} className="source-score roll-workspace" onClose={()=>{if(dialog.current?.open)return;view.setState({open:false});actions.stop();if(page==="sounds"&&opener?.isConnected)opener.focus({preventScroll:true});}} aria-label="声部钢琴卷帘"><header className="roll-workspace-header"><button type="button" id="sourceScoreClose" onClick={actions.close}>返回乐器库</button><strong>声部钢琴卷帘</strong><button type="button" id="sourceScoreStop" onClick={actions.stop}>停止</button></header><div className="source-score-toolbar"><label>查看声部<select id="sourceScoreVoice" value={model.voice} onChange={event=>{view.setState({voice:event.currentTarget.value});actions.choose(event.currentTarget.value);}}>
      {Object.entries(labels).map(([id,name])=><option value={id} key={id}>{name}{id==="drums"?" · 击打类别":" · 主导音高候选"}</option>)}
    </select></label><label>原曲起点（秒）<input id="sourceScoreStart" type="number" min="0" max={duration} step="1" value={model.from} onChange={event=>{view.setState({from:Math.max(0,Math.min(duration,Number(event.currentTarget.value)||0)),follow:false});actions.windowChanged();}} onKeyDown={event=>{if(event.key==="Enter")event.currentTarget.blur();}} /></label><label>显示范围<select id="sourceScoreLength" value={model.duration} onChange={event=>{view.setState({duration:Number(event.currentTarget.value),follow:false});actions.windowChanged();}}><option value="1">1 秒</option><option value="2">2 秒</option><option value="4">4 秒</option><option value="8">8 秒</option><option value="20">20 秒</option><option value="40">40 秒</option></select></label><button id="sourceScorePrevious" onClick={()=>actions.move(-1)} type="button">← 上一段</button><button id="sourceScoreNext" onClick={()=>actions.move(1)} type="button">下一段 →</button><label className="source-follow"><input id="sourceScoreFollow" type="checkbox" checked={model.follow} onChange={event=>view.setState({follow:event.currentTarget.checked})} />跟随编曲播放</label></div><SourceScoreSummary /><div id="sourceScorePlot" className="source-score-plot" role="group" aria-label="声部音符可视化"></div><SourceScoreActions playOriginal={actions.playOriginal} playNotes={actions.playNotes} addNotes={actions.addNotes} /><p className="source-score-notice">音符来自分离声部的周期性音高估计；吉他与键盘是主导音高轨迹，和弦可能漏音，八度与起音可能有误差。弱钢琴声部只保留达到门限的候选。复制候选音符不会改动六条原声音轨。</p></dialog>
   </>;
  }
  flushSync(()=>root.render(<SourceLibrary />));
  return {get:view.getState,set:view.setState,open(from?:HTMLElement){
    opener=from??(document.activeElement instanceof HTMLElement?document.activeElement:null);
    flushSync(()=>view.setState({open:true}));
  },close(){view.setState({open:false});}};
}

export function mountStemStudy(panel: HTMLElement, actions: {
  upload():void; load():void; refresh():void; restore():void;
}) {
  const root = createRoot(panel);
  flushSync(()=>root.render(<StemStudy actions={actions} />));
}

function StemStudy({actions}:{actions:Parameters<typeof mountStemStudy>[1]}) {
  const status=useSourceFeedback(state=>state.stemStatus);
  const canLoad=useSourceFeedback(state=>state.stemReady&&!state.stemBusy);
  const canRestore=useSourceFeedback(state=>state.stemRestore&&!state.stemBusy);
  const retry=useSourceFeedback(state=>state.stemRetry);
  return <>
<div className="night-pocket-info"><p className="night-pocket-meta">AI 分轨 · 六条原声音轨</p><h2>Hong Kong</h2><p>载入人声、鼓、贝斯、吉他、钢琴和其他伴奏，逐轨独奏查看分离效果。分轨可能有串音。</p><p>也可以上传自己喜欢的音乐，听听分轨后的样子。</p></div><div className="night-pocket-controls"><div className="night-pocket-actions"><button className="solid-action" id="stemSessionLoad" onClick={actions.load} type="button" disabled={!canLoad}>载入六条原声音轨</button><button className="outline-action" id="stemSessionRestore" onClick={actions.restore} type="button" disabled={!canRestore}>恢复载入前编曲</button><button className="outline-action" id="stemSessionUpload" onClick={actions.upload} type="button">上传歌曲分轨</button></div><output id="stemSessionStatus" aria-live="polite">{status}</output><button className="text-button" id="stemSessionRefresh" onClick={actions.refresh} type="button" hidden={!retry}>重试检查</button></div>
  </>;
}

export function mountStemStudyLink(host:HTMLElement, open:()=>void) {
  const root=createRoot(host);
  flushSync(()=>root.render(<button type="button" className="text-button" onClick={open}>打开原曲六声部分轨编曲台 ↗</button>));
}
