import { WorkspaceHelpButton,WorkspaceHelpDialog } from "./workspace-dialogs";
import { MaterialTextField } from "./workspace-material-view";
import { createStore,useStore } from "zustand";
import { WorkspaceButton } from "./workspace-command";
import { WorkspaceTempo } from "./workspace-tempo";
import {
  AccountButton, ArrangementEmpty, ArrangementPlayButton, MetronomeButton, ProjectEmptyState, ProjectPreviewButton,
  SourcePlayButton, useWorksHasResults,
} from "./workspace-view-state";
import { SelectionScope, SelectionToolButton } from "./timeline-selection";
import { LabControlLabel, LabDrawer, getLabControls, setLabControls, useLabControls, LabPresetLabel, LabRange, LabValue, StudioAction, PitchViewButton, ScaleSnapButton } from "./studio-lab-controls";
import { ChannelField as ChannelFieldControl, ChannelFilter, ChannelMeter, ChannelName, ChannelPosition, ChannelReset, ChannelToggle, ChannelTrack, useChannelSection } from "./workspace-channel";
import { RecognitionControls, RhythmReview } from "./workspace-recognition";
import { BarLoop,DemoButton,DemoStatus,DrumSequencer,ArrangementStorageNote,SectionLoop,SectionPlayback } from "./arrangement-presentation";
import { LabRecordingControls } from "./lab-recording-view";
import { ScoreInput,ScoreSelect,ScoreFontPicker } from "./score-settings";
import { ScoreHistoryButton,ScoreOctaveButton } from './score-presentation';
import { LabAuditionStatus,SourceLoading } from "./source-feedback";
import { StudioCaptureButton, StudioConfidenceDial, StudioText, useStudioCapture } from './studio-capture-view';
import {
  ArrangementExportButton, ArrangementSaveButton, OctaveControls, PerformanceKeyboardHosts,
  PerformanceStatus, RecordButton, RecordingLockedButton, RecordingLockedInput, RecordingOptions,
  TakeButton, usePerformanceSounding,
} from "./workspace-performance";
import {
  MaterialActionButton, MaterialCaptureDownload, MaterialCaptureSave, MaterialCaptureStatus,
  MaterialCount, MaterialEmpty, MaterialInsertMode, MaterialInsertTarget, MaterialSelection,
  MaterialStorageNote, MaterialTrashToggle, MaterialUseTimbre, MaterialInsertPosition, MaterialInsertBar, MaterialOriginalAudio,
} from "./workspace-material-view";
import { Fragment, useEffect, useSyncExternalStore } from 'react';
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react';

import { hasWorkspaceRoot,renderWorkspaceControl as display } from "./workspace-react";

type Instrument = {id:string; name:string; en?:string; icon:string; desc?:string; custom?:boolean; dx7?:boolean};
export function renderStudioCards(host: HTMLElement, items: Array<Instrument & {sampled:boolean}>, current: string, query:string, select:(id:string)=>void) {
  const visible=items.filter(item=>[item.name,item.en,item.desc,item.id,item.custom?"我的音色":""].join(" ").toLowerCase().includes(query)
    &&(query||!item.dx7||item.id===current));
  display(host,visible.map(item=><button key={item.id} type="button"
    className={`instrument-card${item.custom?' custom':''}${item.id===current?' active':''}`}
    data-instrument={item.id} data-dx7={item.dx7?'true':undefined}
    aria-pressed={item.id===current} onClick={()=>select(item.id)}>
    <span className="card-icon" dangerouslySetInnerHTML={{__html:item.icon}} />
    <strong>{item.name}</strong><small>{item.desc}</small>
    <span className="instrument-source-badge">{item.sampled?'真实采样':'合成音色'}</span>
    <span className="card-bottom"><span className="card-bars"><i/><i/><i/><i/><i/></span><span className="card-check">✓</span></span>
  </button>));
  return visible.length;
}

function LabChoice({id,group,select,className,children}:{id:string;group:"instrument"|"preset";select:(id:string)=>void;className:string;children:ReactNode}) {
  const active=useLabControls(state=>(group==="instrument"?state.instrument:state.presetId)===id);
  return <button type="button" className={className+(active?" active":"")} aria-pressed={active}
    data-lab-instrument={group==="instrument"?id:undefined} data-lab-preset={group==="preset"?id:undefined}
    onClick={()=>select(id)}>{children}</button>;
}

export function renderLabCards(host:HTMLElement,items:Instrument[],select:(id:string)=>void) {
  display(host,items.map(item=><LabChoice key={item.id} id={item.id} group="instrument" className="lab-instrument-button" select={select}>
    <span className="rail-icon" dangerouslySetInnerHTML={{__html:item.icon}} />
    <span><strong>{item.name}</strong><small>{item.en}</small></span>
  </LabChoice>));
}

type LabKey = {midi:number; name:string; chord?:string; symbol?:string; shortcut?:string; black?:boolean; left?:number; inChord?:boolean};
function LabKeyButton({item,drums,play}:{item:LabKey;drums:boolean;play:(midi:number)=>void}) {
  const active=useLabControls(state=>state.sounding.has(item.midi));
  const style=drums?"drum-pad":"piano-key "+(item.black?"black":"white")+(item.inChord?" chord-tone":"");
  return <button type="button" data-midi={item.midi} className={style+(active?" active":"")}
    style={item.black?{left:item.left+"%"}:undefined}
    aria-label={drums?undefined:[item.name,item.chord].filter(Boolean).join(" · ")} title={drums?undefined:item.chord||item.name}
    onPointerDown={event=>{event.preventDefault();play(item.midi);}}>
    {drums?<>{item.name}<small>{item.shortcut}</small></>:
      <span className="piano-key-caption"><span>{item.name}</span>{item.symbol&&<b className="piano-chord-label">{item.symbol}</b>}<small>{item.shortcut}</small></span>}
  </button>;
}

export function renderLabKeys(host:HTMLElement,keys:LabKey[],drums:boolean,play:(midi:number)=>void,inset=0) {
  display(host,keys.map(item=><LabKeyButton key={item.midi} {...{item,drums,play}} />));
  setLabControls({keyboardInset:inset});
}

export function renderLabPresetCards(host:HTMLElement, items:Array<{id:string;name:string;short:string}>, select:(id:string)=>void) {
  display(host,items.map(item=><LabChoice key={item.id} id={item.id} group="preset" className="lab-preset-card" select={select}>
    <strong>{item.name}</strong><small>{item.short}</small>
  </LabChoice>));
}

type ScoreKey = {midi:number; pitch:string; sharp:boolean; left?:number; shortcut?:string; caption?:string; title:string};
export function renderScoreKeys(host: HTMLElement,keys: ScoreKey[],sounding:ReadonlySet<number>,activate:(midi:number)=>void) {
  display(host,keys.map(item=><button key={item.midi} type="button" data-midi={item.midi}
    onClick={event=>{if(!event.detail)activate(item.midi);}} data-shortcut={item.shortcut} aria-keyshortcuts={item.shortcut} aria-label={item.pitch} title={item.title}
    className={(item.sharp?'score-black-key':'score-white-key')+(sounding.has(item.midi)?' is-sounding':'')} style={item.sharp?{left:`${item.left}%`}:undefined}>
    {item.caption&&<span>{item.caption}</span>}
  </button>));
}

type Project = {
  id:string; title:string; memo?:string; color:string; instrumentName:string; keyLabel:string;
  tempo:number; date:string; noteCount:number; canPreview:boolean; wave?:{line:string;area:string};
};
export function renderWorks(host: HTMLElement, projects: Project[], run: (id: string, action: string) => void) {
  display(host,<ProjectGrid>{projects.map(item=><article key={item.id} className="project-card" data-project-id={item.id}>
    <div className="project-art" style={{'--project-accent':item.color,'--project-accent-soft':item.color+'2b'} as CSSProperties}>
      {item.wave&&<svg className="project-wave" viewBox="0 0 250 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="area" d={item.wave.area} /><path className="line" d={item.wave.line} />
      </svg>}
    </div>
    <div className="project-body">
      <h3>{item.title}</h3>{item.memo&&<p>{item.memo}</p>}
      <div className="project-meta-row">
        <span><i/>{item.instrumentName} · {item.keyLabel} · {item.tempo} BPM</span>
        <span>{item.date} · {item.noteCount} 音符</span>
      </div>
    </div>
    <div className="project-card-actions">
      <ProjectPreviewButton id={item.id} enabled={item.canPreview} toggle={() => run(item.id, "preview")} />
      <button className="project-open" type="button" data-project-action="open" onClick={() => run(item.id, "open")}>继续创作</button>
      <button type="button" data-project-action="export-midi" onClick={() => run(item.id, "export-midi")} disabled={!item.noteCount}>导出 MIDI</button>
      <button type="button" data-project-action="rename" onClick={() => run(item.id, "rename")}>重命名</button>
      <button type="button" data-project-action="duplicate" onClick={() => run(item.id, "duplicate")}>复制</button>
      <button className="project-delete" type="button" data-project-action="delete" onClick={() => run(item.id, "delete")}>删除</button>
    </div>
  </article>)}</ProjectGrid>);
}

function ProjectGrid({children}: {children: ReactNode}) {
  const hasResults = useWorksHasResults();
  return <div className="project-grid" id="projectGrid" hidden={!hasResults}>{children}</div>;
}

type PitchHandle={x1:number;x2:number;y:number;hidden:boolean;selected:boolean;name:string};
const pitchHandles=new WeakMap<HTMLElement,string>();
export function renderPitchNodes(host:HTMLElement,notes:PitchHandle[],select:(index:number)=>void,focus:(index:number)=>void) {
  const signature=JSON.stringify(notes);
  if(pitchHandles.get(host)===signature)return;
  pitchHandles.set(host,signature);
  display(host,notes.map(({x1,x2,y,hidden,selected,name},index)=><Fragment key={index}>
    <button type="button" className={`note-body-handle${selected?' selected':''}`} data-note-index={index} onFocus={()=>focus(index)} onClick={()=>select(index)} data-edit-action="move"
      hidden={hidden} style={{left:x1,top:y-8,width:Math.max(8,x2-x1)}} aria-pressed={selected}
      aria-label={`移动音符 ${index+1}：${name}，左右移动时间，上下调整音高`} title="拖动音符本体：左右移动，上下调音高"/>
    <button type="button" className={`note-pitch-handle${selected?' selected':''}`} data-note-index={index} onFocus={()=>focus(index)} onClick={()=>select(index)} data-edit-action="pitch"
      hidden={hidden} style={{left:(x1+Math.max(x1+5,x2))/2-12,top:y+9}} aria-pressed={selected}
      aria-label={`音符 ${index+1}：${name}，上下拖动调音高`} title={`音符 ${index+1} · ${name} · 拖动手柄调音高，拖动音符本体移动`}>
      <span className="pitch-handle-stem" aria-hidden="true"/><span className="pitch-handle-dot" aria-hidden="true">↕</span>
    </button>
    <button type="button" className="note-length-handle" data-note-index={index} onFocus={()=>focus(index)} onClick={()=>select(index)} data-edit-action="resize"
      hidden={!selected} style={{left:Math.max(x1+8,x2)+4,top:y-9}} aria-label={`调整音符 ${index+1} 时长`}>↔</button>
  </Fragment>));
}

export type Message={role:string; kind?:string; mode?:string; text:string};
function inlineText(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((line,i)=>
    line.startsWith('**')&&line.endsWith('**')&&line.length>4?<strong key={i}>{line.slice(2,-2)}</strong>:line);
}

function MessageText({text}: {text:string}) {
  const blocks:Array<{lines:string[];bullet:boolean}>=[];
  let bullets:string[]|undefined;
  for(const line of text.split(/\r?\n/)){
    if(!line.trim()){bullets=undefined;continue;}
    const match=/^\s*[-*•]\s+(.+)$/.exec(line);
    if(match){
      if(!bullets){bullets=[];blocks.push({lines:bullets,bullet:true});}
      bullets.push(match[1]);
    }else{
      bullets=undefined;
      blocks.push({lines:[line],bullet:false});
    }
  }
  return blocks.map(({lines,bullet},i)=>bullet?
    <ul key={i}>{lines.map((line,index)=><li key={index}>{inlineText(line)}</li>)}</ul>:
    <p key={i}>{inlineText(lines[0])}</p>);
}

export function AssistantMessageList({messages}:{messages:readonly Message[]}) {
  return messages.map(({role,kind,mode,text},i)=><article key={i}
    className={`assistant-message ${role==='user'?'user':'reply'}`}
    data-status={kind==='rules'||kind==='error'?kind:undefined}>
    <small>{role==='user'?'你的想法':kind==='rules'?'规则草稿':kind==='error'?'生成提示':mode==='online'?'AI 编曲助手':'示例助手'}</small>
    <div className="assistant-message-text"><MessageText text={text} /></div>
  </article>);
}


type MaterialCard = {
 id:string; name:string; audio?:{duration:number;peaks?:number[]}|null;
 notes:Array<{start:number;duration:number;midi:number}>; bpm:number; instrumentName:string; deletedAt?:number|null;
};
function MaterialWave({item}: {item: MaterialCard}) {
 const peaks=item.audio?.peaks;
 if(peaks?.length)return <svg className="material-wave" viewBox="0 0 240 36" aria-hidden="true">
   {peaks.map((peak,i)=><path key={i} d={`M${(i+.5)*240/peaks.length} ${18-peak*16}v${Math.max(1,peak*32)}`} />)}
 </svg>;
 const {notes}=item;
 if(!notes.length)return null;
 const duration=Math.max(1,...notes.map(note=>note.start+note.duration));
 const min=Math.min(...notes.map(note=>note.midi)),span=Math.max(12,Math.max(...notes.map(note=>note.midi))-min);
 return <svg className="material-wave" viewBox="0 0 240 36" aria-hidden="true">
   {notes.slice(0,200).map((note,i)=><path key={i} d={`M${note.start/duration*240} ${29-(note.midi-min)/span*23}h${Math.max(2,note.duration/duration*240)}`} />)}
 </svg>;
}

export function renderMaterials(host:HTMLElement,items:MaterialCard[],selected:string|null,formatTime:(seconds:number)=>string,select:(id:string)=>void) {
 display(host,items.map(item=><button key={item.id} type="button" className={`material-card${item.id===selected?' selected':''}`}
   data-material-id={item.id} onClick={() => select(item.id)} aria-pressed={item.id===selected}>
   <span className="material-card-type">{item.audio?'原声 + 素材':'旋律素材'}{item.deletedAt?' · 回收站':''}</span>
   <strong>{item.name}</strong><MaterialWave item={item} />
   <small>{item.audio?`原声 ${formatTime(item.audio.duration)} · `:''}{item.notes.length} 音符 · {item.bpm} BPM · {item.instrumentName}</small>
 </button>));
}

export function renderPlacedClips(host:HTMLElement,clips:Array<{id:string;name:string;time:string}>,locked:boolean,remove:(id:string)=>void) {
 display(host,clips.map(clip=><span key={clip.id} className="placed-audio-clip">{clip.name} · {clip.time} 起
  <button type="button" data-remove-audio={clip.id} onClick={() => remove(clip.id)} aria-label={`移除原声片段 ${clip.name}`} disabled={locked}>×</button>
 </span>));
}

export function renderMyPatchCards(host:HTMLElement,patches:Array<{id:string;name:string;baseName:string;color:string;description:string;active:boolean}>,
 load:(id:string)=>void,remove:(id:string)=>void) {
 display(host,patches.map(patch=><article key={patch.id} className={`my-patch-card${patch.active?' active':''}`}
   style={{'--patch-color':patch.color} as CSSProperties}>
   <button className="my-patch-main" type="button" data-load-patch={patch.id} onClick={()=>load(patch.id)}>
     <span>{patch.baseName}</span><strong>{patch.name}</strong><small>{patch.description}</small>
   </button>
   <button className="my-patch-delete" type="button" data-delete-patch={patch.id} aria-label={`删除${patch.name}`}
     onClick={event=>{event.stopPropagation();remove(patch.id);}}>×</button>
 </article>));
}

const projectFilters = createStore(()=>({query:"",category:"all"}));
export const getProjectFilters=projectFilters.getState;
export function resetProjectFilters(){projectFilters.setState({query:"",category:"all"});}

function ProjectSearch({change}:{change?:()=>void}) {
  const query=useStore(projectFilters,state=>state.query);
  return <input id="projectSearch" type="search" placeholder="搜索作品名称、调性或音色" value={query}
    onChange={event=>{projectFilters.setState({query:event.currentTarget.value});change?.();}} />;
}

function ProjectFilters({select}: {select?: (filter: string) => void}) {
  const current=useStore(projectFilters,state=>state.category);
  const filters = [["all", "全部"], ["major", "大调"], ["minor", "小调"], ["unknown", "未识别调性"]];
  return filters.map(([value, label]) => (
    <WorkspaceButton key={value} type="button" data-project-filter={value} aria-pressed={current === value}
      className={current === value ? "active" : undefined} onClick={() => { projectFilters.setState({category:value}); select?.(value); }}>
      {label}
    </WorkspaceButton>
  ));
}

type AudioControlActions = {
  startBlankBtn(): void;
  scorePick(audio:boolean): void;
  scoreImport(file:File,audio:boolean): void;
  grandPianoAuditionBtn(): void;
  restoreAfterglowDriveBtn(): void;
  loadAfterglowDriveBtn(): void;
  undoNightPocketPhrase(): void;
  restoreNightPocketBtn(): void;
  editNightPocketBtn(): void;
  loadNightPocketBtn(): void;
  labSaveRecording(): void;
  labRecordButton(): void;
  labDownloadMidi(): void;
  labRecordingName(name:string): void;
  labDiscardRecording(): void;
  arrangeRecordBeat(): void;
  arrangementBarLoopForm(): void;
  arrangementLoopBtn(): void;
  studioSongTranscription(): void;
  channelPages(section: string): void;
  "channel-filterType"(value: string): void;
  "channel-compressor"(value: boolean): void;
  "channel-bypass"(value: boolean): void;
  trackChannelPosition(value: string): void;
  trackChannelReset(): void;
  trackChannelSelect(value: string): void;
  home(): void;
  removeTracks(): void;
  addEmptyTrack(event: React.MouseEvent<HTMLButtonElement>): void;
  clearAllArrangementTracks(): void;
  aiTrackSelectTool(): void;
  materialInsertTarget(value:string): void;
  materialInsertMode(): void;
  materialImportInput(file:File | undefined): void;
  materialImportBtn(): void;
  materialExportBtn(): void;
  materialRemoveBtn(): void;
  materialUndoInsert(): void;
  materialInsertBtn(): void;
  materialPreviewMelody(): void;
  materialPreviewOriginal(): void;
  materialTrashToggle(): void;
  materialSearch(): void;
  arrangeOpenLibraryBtn(): void;
  materialToMidi(): void;
  studioOpenLibraryBtn(): void;
  materialNameInput(): void;
  downloadStudioAudio(): void;
  saveMaterialBtn(): void;
  recognitionUndo(): void;
  recognitionReanalyze(): void;
  recognitionInstrument(value: string): void;
  recognitionMode(value: string): void;
  recognitionOnsetFirst(checked: boolean): void;
  assignRhythmPitch(index: number, midi: number): void;
  arrangementExportTopBtn(): void;
  arrangeExportBtn(): void;
  arrangeSaveBtn(): void;
  arrangeOctaveUp(): void;
  arrangeOctaveDown(): void;
  arrangeUndoTakeBtn(): void;
  arrangeCancelTakeBtn(): void;
  arrangeRecordBtn(): void;
  arrangeInputInstrument(value: string): void;
  arrangeInputTrack(value: string): void;
  labParameter(key: string, value: string): void;
  scoreHistory(forward: boolean): void;
  scoreOctave(delta: number): void;
  projectFilters(filter: string): void;
  arrangementTempo(value:number): void;
  projectClearFilter(): void;
  projectSearch(): void;
  emptyDemoBtn(): void;
  emptyBackBtn(): void;
  labArpBtn(): void;
  labSavePresetBtn(): void;
  labResetBtn(): void;
  arrangeBackStudioBtn(): void;
  arrangeAutoFillBtn(): void;
  arrangeBrowseDemo(): void;
  arrangeReturnStart(): void;
  timelinePlayBtn(): void;
  arrangePlayBtn(): void;
  arrangementEmptyAddBtn(event: React.MouseEvent<HTMLButtonElement>): void;
  addTrackBtn(event: React.MouseEvent<HTMLButtonElement>): void;
  arrangeMetronomeBtn(): void;
  studioOpenInstruments(): void;
  studioInstrumentSearch(): void;
  demoBtn(): void;
  exportBtn(): void;
  loopBtn(): void;
  metronomeBtn(): void;
  pitchViewBtn(): void;
  waveViewBtn(): void;
  sourcePlayBtn(): void;
  sourceDeleteBtn(): void;
  tempoInput(): void;
  scaleSnapBtn(): void;
  studioOpenAssistant(): void;
  keySummary(): void;
  authBtn(): void;
  saveProjectBtn(): void;
  worksSaveBtn(): void;
  worksNewBtn(): void;
  scoreTempo(): void;
  scoreXmlAttachment(file: File | undefined): void;
  play(): void;
  record(): void;
  refresh(): void;
  chooseFile(): void;
  upload(file: File | undefined): void;
  filter(): void;
  key(): void;
  octave(value: number): void;
  chord(): void;
  previewChord(): void;
};

function StudioInstrumentButton({open}:{open?:()=>void}) {
  const name=useStudioCapture(state=>state.instrumentName);
  return <WorkspaceButton type="button" className="rail-instrument studio-open-instruments" id="studioOpenInstruments"
    aria-controls="studioInstrumentDrawer" onClick={open}>{name} · 换音色</WorkspaceButton>;
}

function StudioSampleButton({audition}:{audition?:()=>void}) {
  const label=useStudioCapture(state=>state.sampleButton);
  const busy=useStudioCapture(state=>state.sampleBusy);
  return <button id="grandPianoAuditionBtn" type="button" disabled={busy} onClick={audition}>{label}</button>;
}

function LabPitchSelect({field,action,children,...props}:ComponentPropsWithoutRef<"select">&{field:"tonic"|"mode"|"octave";action?:(value:string)=>void}) {
  const value=useLabControls(state=>state[field]);
  const options=useLabControls(state=>field==="tonic"?state.keyOptions:state.octaveOptions);
  const disabled=useLabControls(state=>state.labDrums);
  return <select {...props} value={value} disabled={disabled} onChange={event=>{
    const next=event.currentTarget.value;
    setLabControls({[field]:next});
    action?.(next);
  }}>{children??options.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select>;
}

function LabFilter({family,change,children}:{family?:boolean;change?:()=>void;children?:ReactNode}) {
  const field=family?"family":"query";
  const value=useLabControls(state=>state[field]);
  const edit=(next:string)=>{setLabControls({[field]:next});change?.();};
  return family?<select id="labInstrumentFamily" value={value} onChange={event=>edit(event.currentTarget.value)}>{children}</select>:
    <input id="labInstrumentSearch" type="search" placeholder="搜索乐器" autoComplete="off" value={value} onChange={event=>edit(event.currentTarget.value)} />;
}

function LabChordSelect({change,children}:{change?:()=>void;children:ReactNode}) {
  const chord=useLabControls(state=>state.chord);
  return <select id="labChordShape" aria-label="和弦指法" value={chord} onChange={event=>{setLabControls({chord:event.currentTarget.value});change?.();}}>{children}</select>;
}

function LabChordPlay({preview}:{preview?:()=>void}) {
  const allowed=useLabControls(state=>state.labChordAvailable);
  return <WorkspaceButton type="button" className="outline-action" id="labChordPlay" disabled={!allowed} onClick={preview}>试听和弦</WorkspaceButton>;
}

const audioControls: Record<string, (actions: Partial<AudioControlActions>) => ReactNode> = {
  startBlankBtn: actions => (<WorkspaceButton className="text-button" id="startBlankBtn" type="button" onClick={actions.startBlankBtn}>从空白手写旋律 ↗</WorkspaceButton>),
  scoreAudioFile: actions => (<input id="scoreAudioFile" type="file" accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4" hidden onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) actions.scoreImport?.(file,true); }} />),
  scoreFile: actions => (<input id="scoreFile" type="file" accept=".png,.jpg,.jpeg,.pdf,.musicxml,.xml,.mid,.midi,.mp3,.wav,.m4a,image/png,image/jpeg,application/pdf,application/vnd.recordare.musicxml+xml,audio/midi,audio/mpeg,audio/wav,audio/mp4" hidden onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) actions.scoreImport?.(file,false); }} />),
  scoreOpenAudio: actions => (<WorkspaceButton id="scoreOpenAudio" type="button" onClick={()=>actions.scorePick?.(true)}>导入音频</WorkspaceButton>),
  scoreOpen: actions => (<WorkspaceButton id="scoreOpen" type="button" onClick={()=>actions.scorePick?.(false)}>导入文件</WorkspaceButton>),
  grandPianoAuditionBtn: actions => <StudioSampleButton audition={actions.grandPianoAuditionBtn} />,
  midiConnect: () => <MidiConnectButton className="outline-action" />,
  restoreAfterglowDriveBtn: actions => <DemoButton className="outline-action" id="restoreAfterglowDriveBtn" demo="afterglow" action="restore" onClick={actions.restoreAfterglowDriveBtn}>恢复载入前编曲</DemoButton>,
  loadAfterglowDriveBtn: actions => <DemoButton className="solid-action" id="loadAfterglowDriveBtn" demo="afterglow" action="load" onClick={actions.loadAfterglowDriveBtn}>载入可编辑音符</DemoButton>,
  undoNightPocketPhrase: actions => <DemoButton className="outline-action" id="undoNightPocketPhrase" demo="night" action="undo" onClick={actions.undoNightPocketPhrase}>撤销连贯调整</DemoButton>,
  restoreNightPocketBtn: actions => <DemoButton className="outline-action" id="restoreNightPocketBtn" demo="night" action="restore" onClick={actions.restoreNightPocketBtn}>恢复载入前编曲</DemoButton>,
  editNightPocketBtn: actions => <DemoButton className="solid-action" id="editNightPocketBtn" demo="night" action="edit" onClick={actions.editNightPocketBtn}>载入可编辑音符</DemoButton>,
  loadNightPocketBtn: actions => <DemoButton className="outline-action" id="loadNightPocketBtn" demo="night" action="load" onClick={actions.loadNightPocketBtn}>载入成品分轨</DemoButton>,
  labAuditionStatus: () => <LabAuditionStatus />,
  hongKongLoading: () => <SourceLoading />,
  labRecording: actions => <LabRecordingControls actions={actions} />,
  trackChannelName: () => <ChannelName />,
  trackChannelMeter: () => <ChannelMeter />,
  performanceStatus: () => <PerformanceStatus />,
  recordingOptions: actions => <RecordingOptions selectTrack={actions.arrangeInputTrack}
    selectInstrument={actions.arrangeInputInstrument} changeBeat={actions.arrangeRecordBeat} />,
  performanceKeyboardHosts: () => <PerformanceKeyboardHosts />,
  arrangementBarLoopForm: actions => <BarLoop submit={actions.arrangementBarLoopForm} />,
  arrangementLoopBtn: actions => <SectionLoop toggle={actions.arrangementLoopBtn} />,
  sectionPlayback: () => <SectionPlayback />,
  nightPocketStatus: () => <DemoStatus demo="night" />,
  afterglowDriveStatus: () => <DemoStatus demo="afterglow" />,
  studioSongTranscription: actions => (<WorkspaceButton className="upload-button" id="studioSongTranscription" type="button" onClick={actions.studioSongTranscription}>转为 MIDI</WorkspaceButton>),
  channelPages: actions => <ChannelPages select={actions.channelPages} />,
  "channel-filterType": actions => <ChannelFilter change={actions['channel-filterType']} />,
  "channel-compressor": actions => <ChannelToggle field="compressor" change={actions['channel-compressor']} />,
  "channel-bypass": actions => <ChannelToggle field="bypass" change={actions['channel-bypass']} />,
  trackChannelPosition: actions => <ChannelPosition commit={actions.trackChannelPosition} />,
  trackChannelReset: actions => <ChannelReset reset={actions.trackChannelReset} />,
  trackChannelSelect: actions => <ChannelTrack select={actions.trackChannelSelect} />,
  home: actions => (<a className="brand" href="#" aria-label="Uh Hum 嗯哼编曲 首页" onClick={event => { event.preventDefault(); actions.home?.(); }}>
          <span className="brand-mark" aria-hidden="true"><img src="brand/uh-hum-logo.png" alt="" width="48" height="48" decoding="async" fetchPriority="high" /></span>
          <span className="brand-copy">
            <strong>Uh Hum 嗯哼编曲</strong>
            <small>哼唱作曲工作台</small>
          </span>
        </a>),
  removeTracks: actions => (<WorkspaceButton type="button" id="removeTracks" onClick={actions.removeTracks}>− 删除音轨</WorkspaceButton>),
  addEmptyTrack: actions => (<WorkspaceButton type="button" id="addEmptyTrack" onClick={actions.addEmptyTrack}>＋ 空音轨</WorkspaceButton>),
  clearAllArrangementTracks: actions => (<WorkspaceButton id="clearAllArrangementTracks" type="button" onClick={actions.clearAllArrangementTracks}>清空音轨</WorkspaceButton>),
  aiTrackSelectTool: actions => <SelectionToolButton toggle={actions.aiTrackSelectTool} />,
  aiTrackScope: () => <SelectionScope />,
  materialInsertTarget: actions => <MaterialInsertTarget change={actions.materialInsertTarget} />,
  materialInsertMode: actions => <MaterialInsertMode change={actions.materialInsertMode} />,
  materialCount: () => <MaterialCount />,
  materialSelection: () => <MaterialSelection />,
  materialEmpty: () => <MaterialEmpty />,
  materialStorageNote: () => <MaterialStorageNote />,
  materialUseTimbre: () => <MaterialUseTimbre />,
  materialInsertAt: () => <MaterialInsertPosition />,
  materialInsertBar: () => <MaterialInsertBar />,
  materialOriginalAudio: () => <MaterialOriginalAudio />,
  materialImportInput: actions => (<input id="materialImportInput" type="file" accept=".meldclip,.json" hidden onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; actions.materialImportInput?.(file); }} />),
  materialImportBtn: actions => (<button id="materialImportBtn" type="button" onClick={actions.materialImportBtn}>导入素材备份</button>),
  materialExportBtn: actions => <MaterialActionButton id="materialExportBtn" action="export" run={actions.materialExportBtn}>导出素材备份</MaterialActionButton>,
  materialRemoveBtn: actions => <MaterialActionButton id="materialRemoveBtn" action="remove" run={actions.materialRemoveBtn} />,
  materialUndoInsert: actions => <MaterialActionButton id="materialUndoInsert" action="undo" run={actions.materialUndoInsert}>↶ 撤销素材操作</MaterialActionButton>,
  materialInsertBtn: actions => <MaterialActionButton id="materialInsertBtn" action="insert" run={actions.materialInsertBtn}>＋ 放入音轨</MaterialActionButton>,
  materialPreviewMelody: actions => <MaterialActionButton id="materialPreviewMelody" action="melody" run={actions.materialPreviewMelody}>♫ 试听旋律</MaterialActionButton>,
  materialPreviewOriginal: actions => <MaterialActionButton id="materialPreviewOriginal" action="original" run={actions.materialPreviewOriginal}>▶ 试听原声</MaterialActionButton>,
  materialTrashToggle: actions => <MaterialTrashToggle toggle={actions.materialTrashToggle} />,
  materialSearch: actions => <MaterialTextField change={actions.materialSearch} />,
  arrangeOpenLibraryBtn: actions => (<button id="arrangeOpenLibraryBtn" type="button" onClick={actions.arrangeOpenLibraryBtn}>素材库房 ↑</button>),
  materialToMidi: actions => <MaterialActionButton id="materialToMidi" action="midi" run={actions.materialToMidi}>转为 MIDI</MaterialActionButton>,
  studioOpenLibraryBtn: actions => (<WorkspaceButton id="studioOpenLibraryBtn" type="button" onClick={actions.studioOpenLibraryBtn}>已存素材</WorkspaceButton>),
  materialNameInput: actions => <MaterialTextField name change={actions.materialNameInput} />,
  downloadStudioAudio: actions => <MaterialCaptureDownload download={actions.downloadStudioAudio} />,
  saveMaterialBtn: actions => <MaterialCaptureSave save={actions.saveMaterialBtn} />,
  studioMaterialStatus: () => <MaterialCaptureStatus />,
  studioRecognition: actions => <RecognitionControls onMode={actions.recognitionMode}
    onInstrument={actions.recognitionInstrument} onOnset={actions.recognitionOnsetFirst}
    reanalyze={actions.recognitionReanalyze} undo={actions.recognitionUndo} />,
  rhythmReview: actions => <RhythmReview assign={actions.assignRhythmPitch} />,
  arrangementExportTopBtn: actions => <ArrangementExportButton top run={actions.arrangementExportTopBtn} />,
  arrangeExportBtn: actions => <ArrangementExportButton run={actions.arrangeExportBtn} />,
  arrangeSaveBtn: actions => <ArrangementSaveButton save={actions.arrangeSaveBtn} />,
  arrangeOctaves: actions => <OctaveControls up={actions.arrangeOctaveUp} down={actions.arrangeOctaveDown} />,
  arrangeUndoTakeBtn: actions => <TakeButton undo run={actions.arrangeUndoTakeBtn} />,
  arrangeCancelTakeBtn: actions => <TakeButton run={actions.arrangeCancelTakeBtn} />,
  arrangeRecordBtn: actions => <RecordButton toggle={actions.arrangeRecordBtn} />,
  scoreKeyboardRaise: actions => <ScoreOctaveButton delta={12} change={actions.scoreOctave} />,
  scoreKeyboardLower: actions => <ScoreOctaveButton delta={-12} change={actions.scoreOctave} />,
  scoreNotationRedo: actions => <ScoreHistoryButton redo run={()=>actions.scoreHistory?.(true)} />,
  scoreNotationUndo: actions => <ScoreHistoryButton redo={false} run={()=>actions.scoreHistory?.(false)} />,
  driveControl: actions => <LabRange parameter="drive" change={actions.labParameter} />,
  driveValue: () => <LabValue parameter="drive" />,
  spaceControl: actions => <LabRange parameter="space" change={actions.labParameter} />,
  spaceValue: () => <LabValue parameter="space" />,
  brightnessControl: actions => <LabRange parameter="brightness" change={actions.labParameter} />,
  brightnessValue: () => <LabValue parameter="brightness" />,
  releaseControl: actions => <LabRange parameter="release" change={actions.labParameter} />,
  releaseValue: () => <LabValue parameter="release" />,
  sustainControl: actions => <LabRange parameter="sustain" change={actions.labParameter} />,
  sustainValue: () => <LabValue parameter="sustain" />,
  decayControl: actions => <LabRange parameter="decay" change={actions.labParameter} />,
  decayValue: () => <LabValue parameter="decay" />,
  attackControl: actions => <LabRange parameter="attack" change={actions.labParameter} />,
  attackValue: () => <LabValue parameter="attack" />,
  labPresetLabel: () => <LabPresetLabel />,
  projectFilters: actions => <ProjectFilters select={actions.projectFilters} />,
  arrangementTempo: actions => <WorkspaceTempo field="arrangement" commit={actions.arrangementTempo} />,
  projectEmptyState: actions => (<ProjectEmptyState clear={actions.projectClearFilter} back={actions.emptyBackBtn} demo={actions.emptyDemoBtn} />),
  projectSearch: actions => <ProjectSearch change={actions.projectSearch} />,
  labArpBtn: actions => (<WorkspaceButton className="lab-play-button" id="labArpBtn" type="button" onClick={actions.labArpBtn}>
                <span>
                  <svg viewBox="0 0 22 22" aria-hidden="true"><path d="m7 4 11 7-11 7V4Z" /></svg>
                </span>
                <span>
                  <strong>试听琶音</strong>
                  <small>SPACE</small>
                </span>
              </WorkspaceButton>),
  labSavePresetBtn: actions => (<WorkspaceButton className="lab-save" id="labSavePresetBtn" type="button" onClick={actions.labSavePresetBtn}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M4 3.5h10.5l1.5 1.5v11H4v-12.5ZM7 3.5v4h6v-4M7 16v-5h6v5" />
                </svg>
                保存音色
              </WorkspaceButton>),
  labResetBtn: actions => (<WorkspaceButton className="lab-reset" id="labResetBtn" type="button" onClick={actions.labResetBtn}>重置参数</WorkspaceButton>),
  arrangeBackStudioBtn: actions => (<button className="text-button" id="arrangeBackStudioBtn" type="button" onClick={actions.arrangeBackStudioBtn}>返回创作台</button>),
  arrangeAutoFillBtn: actions => (<RecordingLockedButton className="outline-action" id="arrangeAutoFillBtn" type="button" onClick={actions.arrangeAutoFillBtn}>智能配器</RecordingLockedButton>),
  arrangeBrowseDemo: actions => (<WorkspaceButton className="outline-action" id="arrangeBrowseDemo" type="button" onClick={actions.arrangeBrowseDemo}>示范曲</WorkspaceButton>),
  arrangeReturnStart: actions => (<WorkspaceButton className="transport-home" id="arrangeReturnStart" type="button" aria-label="回到开头" title="回到开头" onClick={actions.arrangeReturnStart}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 6l-9 6 9 6z" /></svg>
                    </WorkspaceButton>),
  timelinePlayBtn: actions => <ArrangementPlayButton id="timelinePlayBtn" toggle={actions.timelinePlayBtn} />,
  arrangePlayBtn: actions => <ArrangementPlayButton id="arrangePlayBtn" toggle={actions.arrangePlayBtn} />,
  drumSequencer: () => <DrumSequencer />,
  arrangementFooterStorage: () => <ArrangementStorageNote />,
  arrangementEmptyAddBtn: actions => <ArrangementEmpty add={actions.arrangementEmptyAddBtn} />,
  addTrackBtn: actions => (<RecordingLockedButton className="solid-action" id="addTrackBtn" type="button" onClick={actions.addTrackBtn}>＋ 添加音轨</RecordingLockedButton>),
  arrangeMetronomeBtn: actions => <MetronomeButton id="arrangeMetronomeBtn" toggle={actions.arrangeMetronomeBtn} />,
  studioOpenInstruments: actions => <StudioInstrumentButton open={actions.studioOpenInstruments} />,
  studioInstrumentSearch: actions => (<input type="search" id="studioInstrumentSearch" placeholder="搜索音色（如 DX7）…" onChange={actions.studioInstrumentSearch} />),
  demoBtn: actions => (<WorkspaceButton className="text-button" id="demoBtn" type="button" onClick={actions.demoBtn}>载入示例旋律 <span>↗</span></WorkspaceButton>),
  exportBtn: actions => (<StudioAction action="export" className="export-button" id="exportBtn" type="button" onClick={actions.exportBtn}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 12v4h12v-4" />
            </svg>
            导出 MIDI
          </StudioAction>),
  loopBtn: actions => (<StudioCaptureButton kind="loop" className="ghost-button" onClick={actions.loopBtn}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4 6h9.5L11 3.5M16 14H6.5L9 16.5M14 6l2 2-2 2M6 14l-2-2 2-2" />
              </svg>
              循环
            </StudioCaptureButton>),
  metronomeBtn: actions => <MetronomeButton id="metronomeBtn" toggle={actions.metronomeBtn} />,
  pitchViewBtn: actions => <PitchViewButton view="pitch" select={actions.pitchViewBtn} />,
  waveViewBtn: actions => <PitchViewButton view="wave" select={actions.waveViewBtn} />,
  sourcePlayBtn: actions => <SourcePlayButton toggle={actions.sourcePlayBtn} />,
  sourceDeleteBtn: actions => (<button className="source-delete" id="sourceDeleteBtn" type="button" aria-label="移除录音" onClick={actions.sourceDeleteBtn}>×</button>),
  tempoInput: actions => <WorkspaceTempo field="studio" commit={actions.tempoInput} />,
  scaleSnapBtn: actions => <ScaleSnapButton toggle={actions.scaleSnapBtn} />,
  studioOpenAssistant: actions => (<WorkspaceButton className="solid-action" id="studioOpenAssistant" type="button" onClick={actions.studioOpenAssistant}>AI 成曲</WorkspaceButton>),
  keySummary: actions => (<WorkspaceButton className="key-summary" id="keySummary" type="button" aria-label="查看调性分析" onClick={actions.keySummary}>
          <span className="key-summary-label">当前调性</span>
          <span className="key-summary-main">
            <StudioText tag="strong" field="headerKey" />
            <StudioConfidenceDial />
          </span>
          <StudioText className="key-summary-note" field="headerKeyNote" />
        </WorkspaceButton>),
  helpBtn: () => <WorkspaceHelpButton />,
  helpDialog: () => <WorkspaceHelpDialog />,
  authBtn: actions => <AccountButton open={actions.authBtn} />,
  saveProjectBtn: actions => (<StudioAction action="save" className="save-project-button" id="saveProjectBtn" type="button" onClick={actions.saveProjectBtn}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 3.5h10.5l1.5 1.5v11H4v-12.5ZM7 3.5v4h6v-4M7 16v-5h6v5" />
            </svg>
            保存作品
          </StudioAction>),
  worksSaveBtn: actions => (<WorkspaceButton className="solid-action" id="worksSaveBtn" type="button" onClick={actions.worksSaveBtn}>保存当前旋律</WorkspaceButton>),
  worksNewBtn: actions => (<WorkspaceButton className="outline-action" id="worksNewBtn" type="button" onClick={actions.worksNewBtn}>＋ 新建作品</WorkspaceButton>),
  scoreFont: () => <ScoreFontPicker field="scoreFont" />,
  scoreFontSize: () => <ScoreSelect field="scoreFontSize">{[85,100,115,130,150].map(n=><option key={n} value={n}>{n}%</option>)}</ScoreSelect>,
  scoreTitleFont: () => <ScoreFontPicker field="scoreTitleFont" />,
  scoreComposerFont: () => <ScoreFontPicker field="scoreComposerFont" />,
  scoreLyricistFont: () => <ScoreFontPicker field="scoreLyricistFont" />,
  scoreTempo: actions => <ScoreInput field="scoreTempo" type="number" min="10" max="400" placeholder="BPM" change={actions.scoreTempo} />,
  scorePreviewTempo: actions => <ScoreInput id="scorePreviewTempo" field="scoreTempo" type="number" min="10" max="400" aria-label="数字乐谱起始 BPM" change={actions.scoreTempo} />,
  scoreXmlAttachment: actions => (<input id="scoreXmlAttachment" type="file" accept=".musicxml,.xml" hidden onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; actions.scoreXmlAttachment?.(file); }} />),
  playBtn: actions => (<StudioCaptureButton kind="play" className="play-button" onClick={actions.play}>
              <svg className="play-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8.5 5.3 19 12 8.5 18.7V5.3Z" />
              </svg>
              <svg className="pause-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5h3v14H8zm5 0h3v14h-3z" />
              </svg>
            </StudioCaptureButton>),
  recordBtn: actions => (<StudioCaptureButton kind="record" className="record-button" onClick={actions.record}>
            <span className="record-core">
              <svg className="mic-icon" viewBox="0 0 28 28" aria-hidden="true">
                <rect x="10" y="4" width="8" height="13" rx="4" />
                <path d="M7 13.5a7 7 0 0 0 14 0M14 20.5V24M10 24h8" />
              </svg>
              <svg className="stop-icon" viewBox="0 0 28 28" aria-hidden="true">
                <rect x="8" y="8" width="12" height="12" rx="2" />
              </svg>
            </span>
          </StudioCaptureButton>),
  studioRefreshInputs: actions => (<button type="button" id="studioRefreshInputs" onClick={actions.refresh}>选择麦克风或音频接口</button>),
  uploadBtn: actions => (<StudioCaptureButton kind="upload" className="upload-button" onClick={actions.chooseFile}>
          <svg viewBox="0 0 22 22" aria-hidden="true">
            <path d="M11 15V3m0 0L7 7m4-4 4 4M4 13v5h14v-5" />
          </svg>
          <span>
            <strong>上传音频 / 视频</strong>
            <small>MP3、WAV、M4A、MP4、MOV · 分析前 45 秒</small>
          </span>
          <b>＋</b>
        </StudioCaptureButton>),
  audioInput: actions => (<input id="audioInput" type="file" accept="audio/*,video/mp4,video/quicktime,.mp4,.mov,.m4a,.aac,.wav,.mp3,.flac,.ogg,.aiff,.aif" hidden onChange={event => { actions.upload?.(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />),
  labInstrumentSearch: actions => <LabFilter change={actions.filter} />,
  labInstrumentFamily: actions => (<LabFilter family change={actions.filter}>
                  <option value="all">全部乐器</option>
                  <option value="keys">键盘与槌击</option>
                  <option value="strings">吉他与弦乐</option>
                  <option value="bass">贝斯</option>
                  <option value="winds">管乐</option>
                  <option value="synth">合成器</option>
                  <option value="drums">鼓组</option>
                  <option value="other">其他</option>
                </LabFilter>),
  labBuiltinSelection: () => <LabControlLabel field="labBuiltinSelection" />,
  labDx7Selection: () => <LabControlLabel field="labDx7Selection" />,
  labPresetSelection: () => <LabControlLabel field="labPresetSelection" />,
  labInstrumentCount: () => <LabControlLabel output field="labInstrumentCount" />,
  labChordName: () => <LabControlLabel output field="labChordName" />,
  labTonic: actions => <LabPitchSelect field="tonic" id="labTonic" aria-label="实验室主音" action={actions.key} />,
  labScaleMode: actions => (<LabPitchSelect field="mode" id="labScaleMode" aria-label="实验室调式" action={actions.key}><option value="major">自然大调</option><option value="minor">自然小调</option><option value="dorian">多利亚</option><option value="chromatic">半音阶</option></LabPitchSelect>),
  labOctave: actions => (<LabPitchSelect field="octave" id="labOctave" aria-label="演奏键盘音域" action={value=>actions.octave?.(Number(value))} />),
  labChordShape: actions => (<LabChordSelect change={actions.chord}><option value="">请选择和弦</option><optgroup label="三和弦"><option value="major">大三</option><option value="minor">小三</option><option value="dim">减三</option><option value="aug">增三</option></optgroup><optgroup label="七和弦"><option value="7">属七</option><option value="m7">小七</option><option value="maj7">大七</option><option value="mMaj7">小大七</option><option value="m7b5">半减七</option><option value="dim7">减七</option></optgroup></LabChordSelect>),
  labChordPlay: actions => <LabChordPlay preview={actions.previewChord} />,
};

export function mountAudioControls(actions: Partial<AudioControlActions>, scope: ParentNode = document) {
  for (const host of scope.querySelectorAll<HTMLElement>('[data-audio-control]')) {
    const id = host.dataset.audioControl ?? '';
    if (id.startsWith('score') !== Boolean(actions.scoreImport)) continue;
    const render = audioControls[id];
    if (render && !hasWorkspaceRoot(host)) display(host, render(actions));
  }
}


export function renderSamplePacks(host:HTMLElement,packs:[string,Instrument[]][],select:(id:string)=>void) {
 display(host,packs.map(([name,instruments])=><LabDrawer drawer={"pack:"+name} key={name} data-sample-pack={name}>
   <summary><strong>{name} 音色包</strong><span>{instruments.length} 个音色</span><small>{instruments.map(item=>item.name.replace(name+" · ","")).join("、")}</small></summary>
   <div className="lab-instrument-list">{instruments.map(instrument=><LabChoice key={instrument.id} id={instrument.id} group="instrument" className="lab-instrument-button" select={select}>
     <span className="rail-icon" dangerouslySetInnerHTML={{__html:instrument.icon}} />
     <strong>{instrument.name}</strong>
   </LabChoice>)}</div>
 </LabDrawer>));
}

type HarmonyItem = {pitchClass: number; name: string; detected: boolean; symbol: string};

function HarmonyButton({note,index,chords,preview}:{note:HarmonyItem;index:number;chords:boolean;preview:(index:number,chord:boolean)=>void}) {
  const active=useStudioCapture(state=>!chords&&state.activePitch===note.pitchClass);
  const audition=useStudioCapture(state=>state.audition===(chords?"chord:":"note:")+index);
  const classes=[index===0&&"root",!chords&&note.detected&&"detected",active&&"active",audition&&"auditioning"];
  return <button type="button" className={classes.filter(Boolean).join(" ")}
    data-pitch-class={chords?undefined:note.pitchClass} data-harmony-degree={index}
    aria-label={chords?"试听和弦 "+note.symbol:"试听单音 "+note.name}
    onClick={()=>preview(index,chords)}>
    {chords?<><span>{note.name}</span><b>{note.symbol}</b></>:note.name}
  </button>;
}

export function renderStudioHarmony(
  host:HTMLElement, notes:HarmonyItem[], chords:boolean, preview:(index:number,chord:boolean)=>void,
) {
  if(!notes.length) {
    display(host,chords?null:Array.from({length:7},(_,index)=><span key={index}>—</span>));
    return;
  }
  display(host,<>
    {chords&&<small>调内和弦 · 点击试听</small>}
    {notes.map((note,index)=><HarmonyButton key={note.pitchClass} {...{note,index,chords,preview}} />)}
  </>);
}

export function renderAssistantImages(host: HTMLElement, images: {name?: string; dataUrl: string}[], remove: (index: number) => void) {
  display(host, images.map(({name,dataUrl},index) => (
    <div className="assistant-image-thumb" key={index}>
      <img src={dataUrl} alt={name || `参考图片 ${index + 1}`} />
      <button type="button" aria-label={`移除参考图 ${index + 1}`} onClick={() => remove(index)}>×</button>
    </div>
  )));
}

export function renderAssistantQuestions(host: HTMLElement, examples: string[], pick: (question: string) => void) {
  display(host, examples.map(question => (
    <button key={question} type="button" onClick={() => pick(question)}>{question}</button>
  )));
}

function ChannelPages({select}: {select?: (section:string) => void}) {
  const current=useChannelSection();
  const pages = [["basic","基础"],["eq","EQ"],["compressor","压缩"]];
  return pages.map(([section,label]) => (
    <button type="button" key={section} data-channel-page={section} aria-pressed={current === section}
      onClick={()=>select?.(section)}>{label}</button>
  ));
}

type ChannelField = {key:string; label:string; unit:string; step:number; min:number; max:number; log:boolean};
export function renderChannelFields(
  host:HTMLElement, groups:{title:string; section:string; fields:ChannelField[]}[],
  update:(key:string,value:number,commit?:boolean)=>void,
  toValue:(key:string,value:string)=>number,
) {
  display(host, groups.map(({title,section,fields}) => (
    <fieldset key={title} data-channel-category={section}>
      <legend>{title}</legend>
      {fields.map(field=><ChannelFieldControl key={field.key} field={field} update={update} toValue={toValue} />)}
    </fieldset>
  )));
}

type Dx7Voice={id:string;name:string;label:string;bank:string;slot:number};
export function mountDx7LabControls(hosts:Record<"bank"|"search"|"add"|"voices"|"count",HTMLElement>,voices:Dx7Voice[],select:(id:string)=>void,addTrack:()=>void) {
 const banks=[...new Set(voices.map(voice=>voice.bank))];
 if(!getLabControls().dx7Bank)setLabControls({dx7Bank:banks[0]??""});
 function Bank(){
   const value=useLabControls(state=>state.dx7Bank);
   return <select id="dx7LabBank" value={value} onChange={event=>setLabControls({dx7Bank:event.currentTarget.value})}>
     {banks.map(name=><option key={name}>{name}</option>)}<option value="">全部原厂库</option>
   </select>;
 }
 function Search(){
   const query=useLabControls(state=>state.dx7Query);
   return <input type="search" id="dx7LabSearch" placeholder="搜索音色" autoComplete="off" value={query} onChange={event=>setLabControls({dx7Query:event.currentTarget.value})} />;
 }
 function Matches({count=false}:{count?:boolean}){
   const bank=useLabControls(state=>state.dx7Bank), query=useLabControls(state=>state.dx7Query);
   const normalized=query.trim().toLowerCase().replace(/\s+/g," ");
   const matches=voices.filter(voice=>(!bank||voice.bank===bank)&&voice.name.toLowerCase().replace(/\s+/g," ").includes(normalized));
   useEffect(()=>{if(!count)hosts.voices.scrollTop=0;},[bank,query,count]);
   if(count)return <>{matches.length?matches.length+" 个音色":"没有匹配的音色"}</>;
   return matches.map(voice=><LabChoice key={voice.id} id={voice.id} group="instrument" className="lab-dx7-voice" select={select}>
     <strong>{voice.label}</strong><small>{voice.bank} · {String(voice.slot).padStart(2,"0")}</small>
   </LabChoice>);
 }
 display(hosts.bank,<Bank />);display(hosts.search,<Search />);
 display(hosts.voices,<Matches />);display(hosts.count,<Matches count />);
 display(hosts.add,<WorkspaceButton type="button" id="labUseInArrangement" className="primary-button" onClick={addTrack}>＋ 将当前音色加入编曲</WorkspaceButton>);
}

export function renderDrumSteps(
  host: HTMLElement, rows: {midi:number; name:string; active:boolean[]}[],
  disabled: boolean, toggle:(midi:number,step:number)=>void,
) {
  display(host,rows.map(({midi,name,active}) => (
    <div className="drum-step-row" key={midi}>
      <span>{name}</span>
      {active.map((pressed,step) => (
        <button key={step} type="button" className={`drum-step${pressed?" active":""}${step%4===0?" beat-start":""}`}
          data-drum-step={step} data-drum-midi={midi} aria-label={`${name} 第 ${step + 1} 步`}
          aria-pressed={pressed} disabled={disabled} onClick={() => toggle(midi,step)}>{step + 1}</button>
      ))}
    </div>
  )));
}
export function renderDrumPatterns(host:HTMLElement, matching:string[], disabled:boolean, apply:(name:string)=>void, preview:()=>void) {
  const patterns = [["funk","Funk 切分"],["pop80","80s 流行"],["dance","四拍舞曲"],["clear","清空本小节"]];
  display(host,<>
    {patterns.map(([name,label])=>(
      <button key={name} type="button" data-drum-pattern={name}
        aria-pressed={name==="clear"?undefined:matching.includes(name)} disabled={disabled}
        onClick={() => apply(name)}>{label}</button>
    ))}
    <button type="button" id="previewDrumBar" disabled={disabled} onClick={preview}>▶ 试听本小节</button>
  </>);
}

export function mountWorkspaceControl(id: string, actions: Partial<AudioControlActions>) {
  const host = document.querySelector<HTMLElement>(`[data-audio-control="${CSS.escape(id)}"]`);
  if (host && !hasWorkspaceRoot(host)) display(host, audioControls[id](actions));
}

declare global {
  interface Window {
    MeldConnectMidi?: () => Promise<void>;
    MeldMidiConnections?: number;
  }
}

const midiChangeEvent = "meld:midi-connections";
function subscribeMidi(subscriber: () => void) {
  window.addEventListener(midiChangeEvent,subscriber);
  return () => window.removeEventListener(midiChangeEvent,subscriber);
}
export function updateMidiConnections(count:number) {
  if (window.MeldMidiConnections === count) return;
  window.MeldMidiConnections = count;
  window.dispatchEvent(new Event(midiChangeEvent));
}
export function MidiConnectButton({className}: {className?:string}) {
  const count = useSyncExternalStore(subscribeMidi,()=>window.MeldMidiConnections??0,()=>0);
  return <WorkspaceButton className={className} type="button" data-midi-connect="" onClick={()=>void window.MeldConnectMidi?.()}>
    {count ? `MIDI 已连接 · ${count} 台` : "连接 MIDI 键盘"}
  </WorkspaceButton>;
}

type PerformanceKeyActions = {
  start(pointerId:number,midi:number):void;
  finish(pointerId:number):void;
  unlock():void;
};
function performancePointer(midi:number, actions:PerformanceKeyActions) {
  const finish = (event:React.PointerEvent<HTMLButtonElement>) => actions.finish(event.pointerId);
  return {
    onPointerDown(event:React.PointerEvent<HTMLButtonElement>) {
      if (event.button !== 0) return;
      event.preventDefault();
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
      actions.start(event.pointerId,midi);
    },
    onPointerUp:finish, onPointerCancel:finish, onLostPointerCapture:finish,
    onTouchEnd:actions.unlock,
  };
}
type PerformanceKey = {midi:number; left?:number; note:string; chord?:string; shortcut?:string; symbol?:string};
function PerformanceKeyButton({midi,className,...props}: ComponentPropsWithoutRef<"button"> & {midi:number}) {
  const sounding = usePerformanceSounding(midi);
  return <button {...props} type="button" className={className+(sounding?" active":"")} data-perform-midi={midi} />;
}
export function renderPerformanceKeys(host:HTMLElement, keys:PerformanceKey[], actions:PerformanceKeyActions) {
  display(host,keys.map(({midi,left,note,chord,shortcut,symbol}) => (
    <PerformanceKeyButton midi={midi} key={midi} className={`performance-key ${left===undefined?"white":"black"}`}
      style={left===undefined?undefined:{left:`${left}%`}}
      aria-label={`演奏 ${note}${chord?" · "+chord:""}`} title={chord||note} {...performancePointer(midi,actions)}>
      <small className="performance-shortcut">{shortcut}</small><span className="performance-note">{note}</span>
      <b className="piano-chord-label">{symbol}</b>
    </PerformanceKeyButton>
  )));
}
export function renderPerformancePads(host:HTMLElement, keys:{midi:number; name:string; key:string}[], actions:PerformanceKeyActions) {
  display(host,keys.map(({midi,name,key}) => (
    <PerformanceKeyButton midi={midi} key={midi} className="drum-pad" aria-label={"演奏"+name}
      {...performancePointer(midi,actions)}>
      <strong>{name}</strong><span>{key}</span><small>MIDI {midi}</small>
    </PerformanceKeyButton>
  )));
}
