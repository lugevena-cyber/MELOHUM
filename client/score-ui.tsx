import { createStore,useStore } from 'zustand';
import { bindScorePan } from './score-viewport';
import type { createScoreViewport } from './score-viewport';
import { useRef,useState } from 'react';
import { renderWorkspaceControl as render } from "./workspace-react";

type Digit={text:string;octave:number};
type ScoreNote={length:number;start:number;labels:Digit[];extension?:number;lines?:number;dots?:number;tuplet?:number;detail?:boolean;to?:boolean};
type Staff={name:string;voices:ScoreNote[][]};
type WrittenScore={recognized?:false;title?:string;tonic:string;meter:string;beatsPerBar:number;bars:Staff[][]};
type RecognizedScore={recognized:true;title?:string;tonic:string;meter:string;beatsPerBar:number;bars:{voices:Staff[];start:number;end:number;number?:number|string;meter?:string}[]};
type Metadata={title:string;key:{name:string;mode:string};instrumentName:string;composer?:string;lyricist?:string};
const spell=(name:string)=>name.replace('b','♭').replace('#','♯');

function ScorePaper({data,metadata,expression}:{data?:WrittenScore|RecognizedScore;metadata?:Metadata;expression?:string}) {
  return <div className="score-notation-paper">
    {metadata&&<header className="score-paper-header">
      <h3>{metadata.title}</h3>
      <div><p>{spell(metadata.key.name)}{metadata.key.mode==='minor'?' 小调':' 大调'}</p><p>配器：{metadata.instrumentName}</p></div>
      <div className="score-paper-credits">
        {metadata.composer&&<p className="score-paper-composer">作曲：{metadata.composer}</p>}
        {metadata.lyricist&&<p className="score-paper-lyricist">作词：{metadata.lyricist}</p>}
      </div>
    </header>}
    {data?<NumberedScore data={data} expression={expression}/>:<div className="score-vex-host"/>}
  </div>;
}

const playingTokens=createStore(()=>[] as string[]);
export function setPlayingScoreTokens(ids:string[]) {
  const previous=playingTokens.getState();
  if(previous.length!==ids.length||previous.some((id,index)=>id!==ids[index])) playingTokens.setState(ids,true);
}
function ScoreToken({id,children,...attributes}:React.ComponentPropsWithoutRef<"span"> & {id:string}) {
  const playing=useStore(playingTokens,ids=>ids.includes(id));
  return <span {...attributes} className={playing?"score-numbered-token playing":"score-numbered-token"} data-token={id}>{children}</span>;
}

function NumberedScore({data,expression}:{data:WrittenScore|RecognizedScore;expression?:string}) {
  const bars=data.recognized?data.bars:data.bars.map(voices=>({voices,number:undefined,meter:undefined,start:undefined,end:undefined}));
  return <div className="score-numbered" data-bar-beats={data.beatsPerBar}>
    {data.title&&<h3 className="score-numbered-title">{data.title}</h3>}
    <p className="score-numbered-info">1 = {spell(data.tonic)}　{data.meter}{expression&&('　'+expression)}</p>
    {bars.map((bar,index)=><section className="score-numbered-measure" key={index} data-measure={index} data-start={bar.start} data-end={bar.end}>
      <small>第 {bar.number||index+1} 小节{bar.meter&&(' · '+bar.meter)}</small>
      {bar.voices.map((staff,staffIndex)=>staff.voices.map((voice,voiceIndex)=><div className="score-numbered-row" key={staffIndex+':'+voiceIndex}>
        <small>{staff.name}{voiceIndex>0&&(' '+(voiceIndex+1))}</small>
        {voice.map((note,noteIndex)=>{
          const rest=note.labels.every(label=>label.text==='0');
          const extensions=data.recognized?note.extension??0:Math.max(0,Math.floor(note.length/8)-1);
          return <ScoreToken id={[index,staffIndex,voiceIndex,noteIndex].join(":")} key={noteIndex} data-ticks={data.recognized?note.length*8:note.length}
            data-onset={data.recognized?note.start:note.start/8} data-lines={data.recognized?note.lines:undefined}>
            <span className="score-numbered-digits">{note.labels.map((label,index)=><span key={index}
              data-above={label.octave>0?'·'.repeat(label.octave):''} data-below={label.octave<0?'·'.repeat(-label.octave):''}>{label.text}</span>)}</span>
            {(rest?' 0':' –').repeat(extensions)}
            {data.recognized&&'.'.repeat(note.dots??0)}
            {data.recognized&&(note.tuplet||note.detail)?<sup>{note.tuplet??(Number(note.length.toFixed(2))+' 拍')}</sup>:null}
            {note.to&&!rest?'⌒':''}
          </ScoreToken>;
        })}
      </div>))}
    </section>)}
  </div>;
}

export function renderScorePaper(host:HTMLElement,paper?:{data?:WrittenScore|RecognizedScore;metadata?:Metadata;expression?:string}) {
  render(host,paper?<ScorePaper {...paper}/>:null);
  return host.querySelector<HTMLElement>('.score-vex-host');
}

type Choice={part:number;measure:string;note:number};
type ScorePart={index:number;name:string;notes:{index:number;measure:string;pitch:string}[]};
type Correction={parts:ScorePart[];initial?:Choice;status?:string;audition:(choice:Choice)=>Promise<string|undefined>;apply:(choice:Choice,pitch:string)=>Promise<string|undefined>};

function PitchCorrection({options}:{options:Correction}) {
  const first=options.parts[0];
  const [selection,setSelection]=useState<Choice>(options.initial??{part:first.index,measure:first.notes[0].measure,note:first.notes[0].index});
  const part=options.parts.find(item=>item.index===selection.part)??first;
  const measures=[...new Set(part.notes.map(note=>note.measure))];
  const measure=measures.includes(selection.measure)?selection.measure:measures[0];
  const notes=part.notes.filter(note=>note.measure===measure);
  const note=notes.find(note=>note.index===selection.note)??notes[0];
  const [text,setText]=useState(note.pitch);
  const [status,setStatus]=useState(options.status??'');
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  function choose(nextPart:ScorePart,nextMeasure:string,index?:number) {
    const next=nextPart.notes.find(note=>note.index===index&&note.measure===nextMeasure)??nextPart.notes.find(note=>note.measure===nextMeasure)!;
    setSelection({part:nextPart.index,measure:nextMeasure,note:next.index});
    setText(next.pitch);
    setStatus('');
  }
  async function run(apply:boolean) {
    if(pending.current)return;
    pending.current=true;
    setBusy(true);
    setStatus('');
    const choice={part:part.index,measure,note:note.index};
    try{setStatus((await (apply?options.apply(choice,text):options.audition(choice)))??'');}
    catch(error){setStatus((error as Error).message||'无法完成音高校正。');}
    finally{pending.current=false;setBusy(false);}
  }
  return <>
    <label>声部 <select id="scoreEditPart" disabled={busy} value={part.index} onChange={event=>{
      const next=options.parts.find(item=>item.index===Number(event.target.value))!;
      choose(next,next.notes[0].measure);
    }}>{options.parts.map(item=><option value={item.index} key={item.index}>{item.name}</option>)}</select></label>
    <label>小节 <select id="scoreEditMeasure" disabled={busy} value={measure} onChange={event=>choose(part,event.target.value)}>
      {measures.map(value=><option key={value}>{value}</option>)}</select></label>
    <label>音符 <select id="scoreEditNote" disabled={busy} value={note.index} onChange={event=>choose(part,measure,Number(event.target.value))}>
      {notes.map(item=><option key={item.index} value={item.index}>{item.index+1} · {item.pitch}</option>)}</select></label>
    <label>书写音高 <input id="scoreEditPitch" disabled={busy} value={text} onChange={event=>setText(event.target.value)}
      type="text" aria-label="书写音高，例如 F#4 或 Bb3" placeholder="例如 F#4" maxLength={5}/></label>
    <button id="scoreEditAudition" disabled={busy} type="button" onClick={()=>void run(false)}>试听此音</button>
    <button id="scoreEditApply" disabled={busy} type="button" onClick={()=>void run(true)}>应用音高</button>
    <output id="scoreEditStatus" role="status">{status}</output>
  </>;
}

export function renderScoreCorrection(host:HTMLElement,options?:Correction) {
  render(host,options?.parts.length?<PitchCorrection options={options}/>:null);
}

export function renderScoreWarnings(host:HTMLElement,warnings:string[]) {
  render(host,warnings.map((warning,index)=><li key={index}>{warning}</li>));
  host.hidden=!warnings.length;
}

export function renderDegreeKeys(host:HTMLElement,select:(degree:number)=>void) {
  render(host,Array.from({length:8},(_,degree)=><button type="button" key={degree} aria-label={degree?'音级 '+degree:'休止符 0'}
    onClick={()=>select(degree)}>{degree}</button>));
}


function OriginalScoreTools({view,pages,turn,magnify,viewport}:{
  view:ReturnType<typeof createScoreViewport>;pages:number;turn:(delta:number)=>void;magnify:(delta:number)=>void;viewport:HTMLElement;
}) {
  const {page,zoom}=useStore(view.store);
  const [pan,setPan]=useState(()=>viewport.hasAttribute('data-score-pan'));
  return <>
    <button type="button" id="scorePrevious" aria-label="上一页" hidden={!pages} disabled={page<=1} onClick={()=>turn(-1)}>‹</button>
    <output id="scorePageNumber" aria-label="页码" hidden={!pages}>{page} / {pages}</output>
    <button type="button" id="scoreNext" aria-label="下一页" hidden={!pages} disabled={page>=pages} onClick={()=>turn(1)}>›</button>
    <button type="button" id="scoreZoomOut" aria-label="缩小" disabled={zoom<=.5} onClick={()=>magnify(-.25)}>−</button>
    <button type="button" id="scoreFit" title="重置为适应窗口" onClick={()=>magnify(0)}>{zoom===1?'适应窗口':Math.round(zoom*100)+'%'}</button>
    <button type="button" id="scoreZoomIn" aria-label="放大原谱" disabled={zoom>=3} onClick={()=>magnify(.25)}>＋</button>
    <button type="button" id="scoreOriginalPan" aria-pressed={pan} onClick={()=>setPan(viewport.toggleAttribute('data-score-pan'))}>拖动</button>
  </>;
}

export function mountOriginalScoreTools(host:HTMLElement,viewport:HTMLElement,view:ReturnType<typeof createScoreViewport>,
  turn:(delta:number)=>void,magnify:(delta:number)=>void) {
  bindScorePan(viewport);
  return (pages:number)=>render(host,<OriginalScoreTools {...{view,pages,turn,magnify,viewport}}/>);
}
export function mountDigitalScoreTools(host:HTMLElement,viewport:HTMLElement,view:ReturnType<typeof createScoreViewport>,magnify:(delta:number)=>void) {
  bindScorePan(viewport);
  function Tools() {
    const zoom=useStore(view.store,state=>state.notationZoom);
    const [pan,setPan]=useState(false);
    return <>
      <button id="scoreNotationZoomOut" type="button" aria-label="缩小数字乐谱" disabled={zoom<=.5} onClick={()=>magnify(-.25)}>−</button>
      <button id="scoreNotationFit" type="button" aria-label="数字乐谱适应窗口" title="重置为适应窗口" onClick={()=>magnify(0)}>{zoom===1?'适应窗口':Math.round(zoom*100)+'%'}</button>
      <button id="scoreNotationZoomIn" type="button" aria-label="放大数字乐谱" disabled={zoom>=3} onClick={()=>magnify(.25)}>＋</button>
      <button id="scoreNotationPan" type="button" aria-pressed={pan} onClick={()=>setPan(viewport.toggleAttribute('data-score-pan'))}>拖动</button>
    </>;
  }
  render(host,<Tools/>);
}

export function mountScoreImportStatus(host:HTMLElement) {
  let generation=0;
  const update=(message:string,error=false,cancel?:()=>void)=>{
    render(host,<><p id="scoreStatus" role="status" aria-live="polite" hidden={!message} data-error={error?'':undefined}>{message}</p>
      {cancel&&<button type="button" onClick={cancel}>取消导入</button>}</>);
  };
  update('');
  return {
    update, invalidate(){generation++;},
    begin(message:string) {
      const ticket=++generation;
      update(message,false,()=>{
        if(ticket!==generation)return;
        generation++;
        update('已取消导入。');
      });
      return {current:()=>generation===ticket};
    },
  };
}
