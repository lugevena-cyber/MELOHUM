import { Fragment, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { CSSProperties, ReactNode } from 'react';

const roots=new WeakMap<HTMLElement,ReturnType<typeof createRoot>>();
function display(host: HTMLElement, children: ReactNode) {
  let root=roots.get(host);
  if(!root){root=createRoot(host);roots.set(host,root);}
  const active=root;
  flushSync(()=>active.render(children));
}
type Instrument = {id:string; name:string; en?:string; icon:string; desc?:string; custom?:boolean; dx7?:boolean};
export function renderStudioCards(host: HTMLElement, items: Array<Instrument & {sampled:boolean}>, current: string, select:(id:string)=>void) {
  display(host,items.map(item=><button key={item.id} type="button"
    className={`instrument-card${item.custom?' custom':''}${item.id===current?' active':''}`}
    data-instrument={item.id} data-dx7={item.dx7?'true':undefined}
    data-search={[item.name,item.en,item.desc,item.id,item.custom?'我的音色':''].join(' ').toLowerCase()}
    aria-pressed={item.id===current} onClick={()=>select(item.id)}>
    <span className="card-icon" dangerouslySetInnerHTML={{__html:item.icon}} />
    <strong>{item.name}</strong><small>{item.desc}</small>
    <span className="instrument-source-badge">{item.sampled?'真实采样':'合成音色'}</span>
    <span className="card-bottom"><span className="card-bars"><i/><i/><i/><i/><i/></span><span className="card-check">✓</span></span>
  </button>));
}

export function renderLabCards(host: HTMLElement, items: Instrument[], current: string, select:(id:string)=>void) {
  display(host,items.map(item=><button key={item.id} type="button"
    className={`lab-instrument-button${item.id===current?' active':''}`}
    data-lab-instrument={item.id} aria-pressed={item.id===current} onClick={()=>select(item.id)}>
    <span className="rail-icon" dangerouslySetInnerHTML={{__html:item.icon}} />
    <span><strong>{item.name}</strong><small>{item.en}</small></span>
  </button>));
}

type LabKey = {midi:number; name:string; chord?:string; symbol?:string; shortcut?:string; black?:boolean; left?:number; inChord?:boolean};
export function renderLabKeys(host: HTMLElement, keys: LabKey[], drums: boolean, play:(midi:number)=>void) {
  display(host,keys.map(item=><button key={item.midi} type="button" data-midi={item.midi}
    className={drums?'drum-pad':`piano-key ${item.black?'black':'white'}${item.inChord?' chord-tone':''}`}
    style={item.black?{left:`${item.left}%`}:undefined}
    aria-label={drums?undefined:[item.name,item.chord].filter(Boolean).join(' · ')} title={drums?undefined:item.chord||item.name}
    onPointerDown={event=>{event.preventDefault();play(item.midi);}}>
    {drums?<>{item.name}<small>{item.shortcut}</small></>:
      <span className="piano-key-caption"><span>{item.name}</span>{item.symbol&&<b className="piano-chord-label">{item.symbol}</b>}<small>{item.shortcut}</small></span>}
  </button>));
}

export function renderLabPresetCards(host: HTMLElement, items:Array<{id:string;name:string;short:string;active:boolean}>, select:(id:string)=>void) {
  display(host,items.map(item=><button key={item.id} type="button" data-lab-preset={item.id} aria-pressed={item.active}
    className={`lab-preset-card${item.active?' active':''}`} onClick={()=>select(item.id)}>
    <strong>{item.name}</strong><small>{item.short}</small>
  </button>));
}

type ScoreKey = {midi:number; pitch:string; sharp:boolean; left?:number; shortcut?:string; caption?:string; title:string};
export function renderScoreKeys(host: HTMLElement,keys: ScoreKey[],sounding:ReadonlySet<number>=new Set()) {
  display(host,keys.map(item=><button key={item.midi} type="button" data-midi={item.midi}
    data-shortcut={item.shortcut} aria-keyshortcuts={item.shortcut} aria-label={item.pitch} title={item.title}
    className={(item.sharp?'score-black-key':'score-white-key')+(sounding.has(item.midi)?' is-sounding':'')} style={item.sharp?{left:`${item.left}%`}:undefined}>
    {item.caption&&<span>{item.caption}</span>}
  </button>));
}

type Project = {
  id:string; title:string; memo?:string; color:string; instrumentName:string; keyLabel:string;
  tempo:number; date:string; noteCount:number; canPreview:boolean; wave?:{line:string;area:string};
};
export function renderWorks(host: HTMLElement, projects: Project[], run: (id: string, action: string) => void) {
  display(host,projects.map(item=><article key={item.id} className="project-card" data-project-id={item.id}>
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
      <button type="button" data-project-action="preview" onClick={() => run(item.id, "preview")} aria-pressed={false} title="试听最多 12 秒的已保存音符" disabled={!item.canPreview}>试听音符</button>
      <button className="project-open" type="button" data-project-action="open" onClick={() => run(item.id, "open")}>继续创作</button>
      <button type="button" data-project-action="export-midi" onClick={() => run(item.id, "export-midi")} disabled={!item.noteCount}>导出 MIDI</button>
      <button type="button" data-project-action="rename" onClick={() => run(item.id, "rename")}>重命名</button>
      <button type="button" data-project-action="duplicate" onClick={() => run(item.id, "duplicate")}>复制</button>
      <button className="project-delete" type="button" data-project-action="delete" onClick={() => run(item.id, "delete")}>删除</button>
    </div>
  </article>));
}

type PitchHandle={x1:number;x2:number;y:number;hidden:boolean;selected:boolean;name:string};
const pitchHandles=new WeakMap<HTMLElement,string>();
export function renderPitchNodes(host:HTMLElement,notes:PitchHandle[]) {
  const signature=JSON.stringify(notes);
  if(pitchHandles.get(host)===signature)return;
  pitchHandles.set(host,signature);
  display(host,notes.map(({x1,x2,y,hidden,selected,name},index)=><Fragment key={index}>
    <button type="button" className={`note-body-handle${selected?' selected':''}`} data-note-index={index} data-edit-action="move"
      hidden={hidden} style={{left:x1,top:y-8,width:Math.max(8,x2-x1)}} aria-pressed={selected}
      aria-label={`移动音符 ${index+1}：${name}，左右移动时间，上下调整音高`} title="拖动音符本体：左右移动，上下调音高"/>
    <button type="button" className={`note-pitch-handle${selected?' selected':''}`} data-note-index={index} data-edit-action="pitch"
      hidden={hidden} style={{left:(x1+Math.max(x1+5,x2))/2-12,top:y+9}} aria-pressed={selected}
      aria-label={`音符 ${index+1}：${name}，上下拖动调音高`} title={`音符 ${index+1} · ${name} · 拖动手柄调音高，拖动音符本体移动`}>
      <span className="pitch-handle-stem" aria-hidden="true"/><span className="pitch-handle-dot" aria-hidden="true">↕</span>
    </button>
    <button type="button" className="note-length-handle" data-note-index={index} data-edit-action="resize"
      hidden={!selected} style={{left:Math.max(x1+8,x2)+4,top:y-9}} aria-label={`调整音符 ${index+1} 时长`}>↔</button>
  </Fragment>));
}

type Message={role:string; kind?:string; mode?:string; text:string};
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

export function renderAssistantLog(host: HTMLElement,messages:readonly Message[]) {
  display(host,messages.map(({role,kind,mode,text},i)=><article key={i}
    className={`assistant-message ${role==='user'?'user':'reply'}`}
    data-status={kind==='rules'||kind==='error'?kind:undefined}>
    <small>{role==='user'?'你的想法':kind==='rules'?'规则草稿':kind==='error'?'生成提示':mode==='online'?'AI 编曲助手':'示例助手'}</small>
    <div className="assistant-message-text"><MessageText text={text} /></div>
  </article>));
}


export function renderDx7LabVoices(host: HTMLElement,voices:Array<{id:string;label:string;bank:string;slot:number}>,selected:string,select:(id:string)=>void) {
  display(host,voices.map(voice=><button key={voice.id} type="button"
    className={`lab-dx7-voice${voice.id===selected?' active':''}`} data-lab-instrument={voice.id} onClick={()=>select(voice.id)} aria-pressed={voice.id===selected}>
    <strong>{voice.label}</strong><small>{voice.bank} · {String(voice.slot).padStart(2,'0')}</small>
  </button>));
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

function ProjectFilters({select}: {select?: (filter: string) => void}) {
  const [current, setCurrent] = useState("all");
  const filters = [["all", "全部"], ["major", "大调"], ["minor", "小调"], ["unknown", "未识别调性"]];
  return filters.map(([value, label]) => (
    <button key={value} type="button" data-project-filter={value} aria-pressed={current === value}
      className={current === value ? "active" : undefined} onClick={() => { setCurrent(value); select?.(value); }}>
      {label}
    </button>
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
  labRecordingName(): void;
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
  materialInsertAt(): void;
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
  arrangementTempo(): void;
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
  helpBtn(): void;
  authBtn(): void;
  saveProjectBtn(): void;
  worksSaveBtn(): void;
  worksNewBtn(): void;
  helpCloseBtn(): void;
  scoreTypography(): void;
  scoreTempo(): void;
  scorePreviewTempo(value: string): void;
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

function initializeDisabled(button: HTMLButtonElement | null) {
  if (button) button.disabled = true;
}

const audioControls: Record<string, (actions: Partial<AudioControlActions>) => ReactNode> = {
  startBlankBtn: actions => (<button className="text-button" id="startBlankBtn" type="button" onClick={actions.startBlankBtn}>从空白手写旋律 ↗</button>),
  scoreAudioFile: actions => (<input id="scoreAudioFile" type="file" accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4" hidden onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) actions.scoreImport?.(file,true); }} />),
  scoreFile: actions => (<input id="scoreFile" type="file" accept=".png,.jpg,.jpeg,.pdf,.musicxml,.xml,.mid,.midi,.mp3,.wav,.m4a,image/png,image/jpeg,application/pdf,application/vnd.recordare.musicxml+xml,audio/midi,audio/mpeg,audio/wav,audio/mp4" hidden onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) actions.scoreImport?.(file,false); }} />),
  scoreOpenAudio: actions => (<button id="scoreOpenAudio" type="button" onClick={()=>actions.scorePick?.(true)}>导入音频</button>),
  scoreOpen: actions => (<button id="scoreOpen" type="button" onClick={()=>actions.scorePick?.(false)}>导入文件</button>),
  grandPianoAuditionBtn: actions => (<button id="grandPianoAuditionBtn" type="button" onClick={actions.grandPianoAuditionBtn}>▶ 试听 Grand Piano</button>),
  midiConnect: () => <MidiConnectButton className="outline-action" />,
  restoreAfterglowDriveBtn: actions => (<button className="outline-action" id="restoreAfterglowDriveBtn" type="button" ref={initializeDisabled} onClick={actions.restoreAfterglowDriveBtn}>恢复载入前编曲</button>),
  loadAfterglowDriveBtn: actions => (<button className="solid-action" id="loadAfterglowDriveBtn" type="button" onClick={actions.loadAfterglowDriveBtn}>载入可编辑音符</button>),
  undoNightPocketPhrase: actions => (<button className="outline-action" id="undoNightPocketPhrase" type="button" hidden onClick={actions.undoNightPocketPhrase}>撤销连贯调整</button>),
  restoreNightPocketBtn: actions => (<button className="outline-action" id="restoreNightPocketBtn" type="button" ref={initializeDisabled} onClick={actions.restoreNightPocketBtn}>恢复载入前编曲</button>),
  editNightPocketBtn: actions => (<button className="solid-action" id="editNightPocketBtn" type="button" onClick={actions.editNightPocketBtn}>载入可编辑音符</button>),
  loadNightPocketBtn: actions => (<button className="outline-action" id="loadNightPocketBtn" type="button" onClick={actions.loadNightPocketBtn}>载入成品分轨</button>),
  labSaveRecording: actions => (<button className="outline-action" type="button" id="labSaveRecording" hidden onClick={actions.labSaveRecording}>保存到编曲素材库</button>),
  labRecordButton: actions => (<button className="solid-action" type="button" id="labRecordButton" aria-pressed="false" onClick={actions.labRecordButton}>开始录音</button>),
  labDownloadMidi: actions => (<button className="outline-action" type="button" id="labDownloadMidi" hidden onClick={actions.labDownloadMidi}>下载 MIDI</button>),
  labRecordingName: actions => (<input id="labRecordingName" type="text" maxLength={60} autoComplete="off" onInput={actions.labRecordingName} />),
  labDiscardRecording: actions => (<button className="outline-action" type="button" id="labDiscardRecording" hidden onClick={actions.labDiscardRecording}>清除录音预览</button>),
  arrangeRecordBeat: actions => (<input id="arrangeRecordBeat" type="number" min="1" max="999" defaultValue="1" step="1" aria-label="录制开始拍（1=开头）" onInput={actions.arrangeRecordBeat} />),
  arrangementBarLoopForm: actions => (<form className="arrangement-bar-loop" id="arrangementBarLoopForm" onSubmit={event => { event.preventDefault(); actions.arrangementBarLoopForm?.(); }}>
                  <label>起始小节 <input id="arrangementBarLoopStart" type="number" min="1" step="1" defaultValue="1" required /></label>
                  <label>结束小节 <input id="arrangementBarLoopEnd" type="number" min="1" step="1" defaultValue="4" required /></label>
                  <button className="outline-action" type="submit" id="arrangementBarLoopBtn" aria-pressed="false">循环选中轨道</button>
                  <output id="arrangementBarLoopStatus" aria-live="polite"></output>
                </form>),
  arrangementLoopBtn: actions => (<button className="outline-action" id="arrangementLoopBtn" type="button" aria-describedby="arrangementLoopRange" aria-pressed="false" ref={initializeDisabled} onClick={actions.arrangementLoopBtn}>段落循环</button>),
  studioSongTranscription: actions => (<button className="upload-button" id="studioSongTranscription" type="button" onClick={actions.studioSongTranscription}>转为 MIDI</button>),
  channelPages: actions => <ChannelPages select={actions.channelPages} />,
  "channel-filterType": actions => (<select id="channel-filterType" onChange={event => actions['channel-filterType']?.(event.currentTarget.value)}><option value="off">关闭</option><option value="lowpass">低通 LPF</option><option value="highpass">高通 HPF</option><option value="bandpass">带通 BPF</option><option value="notch">陷波 NOTCH</option></select>),
  "channel-compressor": actions => (<input id="channel-compressor" type="checkbox" onChange={event => actions['channel-compressor']?.(event.currentTarget.checked)} />),
  "channel-bypass": actions => (<input id="channel-bypass" type="checkbox" onChange={event => actions['channel-bypass']?.(event.currentTarget.checked)} />),
  trackChannelPosition: actions => (<input id="trackChannelPosition" type="number" min="1" step="0.25" defaultValue="1" onBlur={event => actions.trackChannelPosition?.(event.currentTarget.value)} onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }} />),
  trackChannelReset: actions => (<button id="trackChannelReset" data-channel-category="basic" type="button" onClick={actions.trackChannelReset}>重置通道</button>),
  trackChannelSelect: actions => (<select id="trackChannelSelect" aria-label="当前调音音轨" onChange={event => actions.trackChannelSelect?.(event.currentTarget.value)}></select>),
  home: actions => (<a className="brand" href="#" aria-label="Melohum 首页" onClick={event => { event.preventDefault(); actions.home?.(); }}>
          <span className="brand-mark" aria-hidden="true"><img src="brand/melohum-circle.svg" alt="" width="48" height="48" decoding="async" fetchPriority="high" /></span>
          <span className="brand-copy">
            <strong>Melohum</strong>
            <small>哼唱作曲工作台</small>
          </span>
        </a>),
  removeTracks: actions => (<button type="button" id="removeTracks" onClick={actions.removeTracks}>− 删除音轨</button>),
  addEmptyTrack: actions => (<button type="button" id="addEmptyTrack" onClick={actions.addEmptyTrack}>＋ 空音轨</button>),
  clearAllArrangementTracks: actions => (<button id="clearAllArrangementTracks" type="button" onClick={actions.clearAllArrangementTracks}>清空音轨</button>),
  aiTrackSelectTool: actions => (<button id="aiTrackSelectTool" type="button" aria-pressed="false" title="点击或拖框选轨，Ctrl / Command 多选；点击时间线外取消选轨" onClick={actions.aiTrackSelectTool}>选择</button>),
  materialInsertTarget: actions => (<select id="materialInsertTarget" onChange={event => actions.materialInsertTarget?.(event.currentTarget.value)}><option value="new">新建一条音轨</option><option value="current">当前音轨</option></select>),
  materialInsertMode: actions => (<select id="materialInsertMode" onChange={actions.materialInsertMode}><option value="melody">旋律音符 · 可换音色</option><option value="audio">原声录音 · 保留原速与原音高</option></select>),
  materialInsertAt: actions => (<select id="materialInsertAt" onChange={actions.materialInsertAt}><option value="cursor">播放线所在位置</option><option value="bar">指定小节</option></select>),
  materialImportInput: actions => (<input id="materialImportInput" type="file" accept=".meldclip,.json" hidden onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; actions.materialImportInput?.(file); }} />),
  materialImportBtn: actions => (<button id="materialImportBtn" type="button" onClick={actions.materialImportBtn}>导入素材备份</button>),
  materialExportBtn: actions => (<button id="materialExportBtn" type="button" ref={initializeDisabled} onClick={actions.materialExportBtn}>导出素材备份</button>),
  materialRemoveBtn: actions => (<button id="materialRemoveBtn" type="button" ref={initializeDisabled} onClick={actions.materialRemoveBtn}>移入回收站</button>),
  materialUndoInsert: actions => (<button id="materialUndoInsert" type="button" ref={initializeDisabled} onClick={actions.materialUndoInsert}>↶ 撤销素材操作</button>),
  materialInsertBtn: actions => (<button id="materialInsertBtn" className="material-primary" type="button" ref={initializeDisabled} onClick={actions.materialInsertBtn}>＋ 放入音轨</button>),
  materialPreviewMelody: actions => (<button id="materialPreviewMelody" type="button" ref={initializeDisabled} onClick={actions.materialPreviewMelody}>♫ 试听旋律</button>),
  materialPreviewOriginal: actions => (<button id="materialPreviewOriginal" type="button" ref={initializeDisabled} onClick={actions.materialPreviewOriginal}>▶ 试听原声</button>),
  materialTrashToggle: actions => (<button id="materialTrashToggle" type="button" aria-pressed="false" onClick={actions.materialTrashToggle}>回收站</button>),
  materialSearch: actions => (<input id="materialSearch" type="search" placeholder="搜索你的灵感片段…" onInput={actions.materialSearch} />),
  arrangeOpenLibraryBtn: actions => (<button id="arrangeOpenLibraryBtn" type="button" onClick={actions.arrangeOpenLibraryBtn}>素材库房 ↑</button>),
  materialToMidi: actions => (<button id="materialToMidi" type="button" hidden onClick={actions.materialToMidi}>转为 MIDI</button>),
  studioOpenLibraryBtn: actions => (<button id="studioOpenLibraryBtn" type="button" onClick={actions.studioOpenLibraryBtn}>已存素材</button>),
  materialNameInput: actions => (<input id="materialNameInput" maxLength={60} placeholder="名称（选填）" onInput={actions.materialNameInput} />),
  downloadStudioAudio: actions => (<button id="downloadStudioAudio" type="button" hidden onClick={actions.downloadStudioAudio}>下载原声</button>),
  saveMaterialBtn: actions => (<button id="saveMaterialBtn" type="button" ref={initializeDisabled} onClick={actions.saveMaterialBtn}>保存录音</button>),
  recognitionUndo: actions => (<button id="recognitionUndo" type="button" title="可退回最近 5 次解析，音符编辑仍用 Ctrl / ⌘ Z" hidden onClick={actions.recognitionUndo}>撤销解析</button>),
  recognitionReanalyze: actions => (<button id="recognitionReanalyze" type="button" ref={initializeDisabled} onClick={actions.recognitionReanalyze}>按此模式重新解析原声</button>),
  recognitionInstrument: actions => (<select id="recognitionInstrument" onChange={event => actions.recognitionInstrument?.(event.currentTarget.value)}></select>),
  recognitionMode: actions => (<select id="recognitionMode" onChange={event => actions.recognitionMode?.(event.currentTarget.value)}><option value="vocal">人声哼唱</option><option value="instrument">模仿乐器</option></select>),
  recognitionOnsetFirst: actions => (<input id="recognitionOnsetFirst" type="checkbox" onChange={event => actions.recognitionOnsetFirst?.(event.currentTarget.checked)} />),
  arrangementExportTopBtn: actions => (<button className="arrangement-export-shortcut" id="arrangementExportTopBtn" type="button" ref={initializeDisabled} onClick={actions.arrangementExportTopBtn}>导出多轨 MIDI</button>),
  arrangeExportBtn: actions => (<button id="arrangeExportBtn" type="button" onClick={actions.arrangeExportBtn}>导出多轨 MIDI</button>),
  arrangeSaveBtn: actions => (<button className="outline-action" id="arrangeSaveBtn" type="button" onClick={actions.arrangeSaveBtn}>保存编曲</button>),
  arrangeOctaveUp: actions => (<button id="arrangeOctaveUp" type="button" aria-label="键盘升高八度" onClick={actions.arrangeOctaveUp}>＋</button>),
  arrangeOctaveDown: actions => (<button id="arrangeOctaveDown" type="button" aria-label="键盘降低八度" onClick={actions.arrangeOctaveDown}>−</button>),
  arrangeUndoTakeBtn: actions => (<button id="arrangeUndoTakeBtn" type="button" ref={initializeDisabled} onClick={actions.arrangeUndoTakeBtn}>↶ 撤销写入</button>),
  arrangeCancelTakeBtn: actions => (<button id="arrangeCancelTakeBtn" type="button" ref={initializeDisabled} onClick={actions.arrangeCancelTakeBtn}>取消本次</button>),
  arrangeRecordBtn: actions => (<button className="record-take-button" id="arrangeRecordBtn" type="button" onClick={actions.arrangeRecordBtn}>● 开始录制</button>),
  arrangeInputInstrument: actions => (<select id="arrangeInputInstrument" aria-label="待录音轨音色" onChange={event => actions.arrangeInputInstrument?.(event.currentTarget.value)}></select>),
  arrangeInputTrack: actions => (<select id="arrangeInputTrack" aria-label="待录音轨" onChange={event => actions.arrangeInputTrack?.(event.currentTarget.value)}></select>),
  scoreKeyboardRaise: actions => (<button id="scoreKeyboardRaise" type="button" aria-label="键盘升高八度" onClick={() => actions.scoreOctave?.(12)}>＋ 八度</button>),
  scoreKeyboardLower: actions => (<button id="scoreKeyboardLower" type="button" aria-label="键盘降低八度" onClick={() => actions.scoreOctave?.(-12)}>− 八度</button>),
  scoreNotationRedo: actions => (<button id="scoreNotationRedo" type="button" ref={initializeDisabled} onClick={() => actions.scoreHistory?.(true)}>重做</button>),
  scoreNotationUndo: actions => (<button id="scoreNotationUndo" type="button" ref={initializeDisabled} onClick={() => actions.scoreHistory?.(false)}>撤销</button>),
  driveControl: actions => (<input id="driveControl" type="range" min="0" max="100" defaultValue="12" onInput={event => actions.labParameter?.("drive", event.currentTarget.value)} />),
  spaceControl: actions => (<input id="spaceControl" type="range" min="0" max="100" defaultValue="18" onInput={event => actions.labParameter?.("space", event.currentTarget.value)} />),
  brightnessControl: actions => (<input id="brightnessControl" type="range" min="300" max="9000" defaultValue="2800" onInput={event => actions.labParameter?.("brightness", event.currentTarget.value)} />),
  releaseControl: actions => (<input id="releaseControl" type="range" min="80" max="3500" defaultValue="700" onInput={event => actions.labParameter?.("release", event.currentTarget.value)} />),
  sustainControl: actions => (<input id="sustainControl" type="range" min="5" max="100" defaultValue="42" onInput={event => actions.labParameter?.("sustain", event.currentTarget.value)} />),
  decayControl: actions => (<input id="decayControl" type="range" min="20" max="2000" defaultValue="260" onInput={event => actions.labParameter?.("decay", event.currentTarget.value)} />),
  attackControl: actions => (<input id="attackControl" type="range" min="5" max="1200" defaultValue="28" onInput={event => actions.labParameter?.("attack", event.currentTarget.value)} />),
  projectFilters: actions => <ProjectFilters select={actions.projectFilters} />,
  arrangementTempo: actions => (<input id="arrangementTempoInput" type="number" defaultValue="84" min="50" max="160" step="1" aria-label="编曲速度 BPM" onBlur={actions.arrangementTempo} onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }} />),
  projectClearFilter: actions => (<button className="outline-action" id="projectClearFilter" type="button" hidden onClick={actions.projectClearFilter}>清除筛选</button>),
  projectSearch: actions => (<input id="projectSearch" type="search" placeholder="搜索作品名称、调性或音色" onChange={actions.projectSearch} />),
  emptyDemoBtn: actions => (<button className="outline-action" id="emptyDemoBtn" type="button" onClick={actions.emptyDemoBtn}>载入示例旋律</button>),
  emptyBackBtn: actions => (<button className="solid-action" id="emptyBackBtn" type="button" onClick={actions.emptyBackBtn}>去创作台</button>),
  labArpBtn: actions => (<button className="lab-play-button" id="labArpBtn" type="button" onClick={actions.labArpBtn}>
                <span>
                  <svg viewBox="0 0 22 22" aria-hidden="true"><path d="m7 4 11 7-11 7V4Z" /></svg>
                </span>
                <span>
                  <strong>试听琶音</strong>
                  <small>SPACE</small>
                </span>
              </button>),
  labSavePresetBtn: actions => (<button className="lab-save" id="labSavePresetBtn" type="button" onClick={actions.labSavePresetBtn}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M4 3.5h10.5l1.5 1.5v11H4v-12.5ZM7 3.5v4h6v-4M7 16v-5h6v5" />
                </svg>
                保存音色
              </button>),
  labResetBtn: actions => (<button className="lab-reset" id="labResetBtn" type="button" onClick={actions.labResetBtn}>重置参数</button>),
  arrangeBackStudioBtn: actions => (<button className="text-button" id="arrangeBackStudioBtn" type="button" onClick={actions.arrangeBackStudioBtn}>返回创作台</button>),
  arrangeAutoFillBtn: actions => (<button className="outline-action" id="arrangeAutoFillBtn" type="button" onClick={actions.arrangeAutoFillBtn}>智能配器</button>),
  arrangeBrowseDemo: actions => (<button className="outline-action" id="arrangeBrowseDemo" type="button" onClick={actions.arrangeBrowseDemo}>示范曲</button>),
  arrangeReturnStart: actions => (<button className="transport-home" id="arrangeReturnStart" type="button" aria-label="回到开头" title="回到开头" onClick={actions.arrangeReturnStart}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 6l-9 6 9 6z" /></svg>
                    </button>),
  timelinePlayBtn: actions => (<button className="play-button" id="timelinePlayBtn" type="button" aria-label="播放编曲" title="播放编曲" onClick={actions.timelinePlayBtn}>
                      <svg className="play-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.3 19 12 8.5 18.7V5.3Z" /></svg>
                      <svg className="pause-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zm5 0h3v14h-3z" /></svg>
                    </button>),
  arrangePlayBtn: actions => (<button className="play-button" id="arrangePlayBtn" type="button" aria-label="播放编曲" onClick={actions.arrangePlayBtn}>
                      <svg className="play-icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M8.5 5.3 19 12 8.5 18.7V5.3Z" />
                      </svg>
                      <svg className="pause-icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M8 5h3v14H8zm5 0h3v14h-3z" />
                      </svg>
                    </button>),
  arrangementEmptyAddBtn: actions => (<button className="solid-action" id="arrangementEmptyAddBtn" type="button" onClick={actions.arrangementEmptyAddBtn}>添加第一条音轨</button>),
  addTrackBtn: actions => (<button className="solid-action" id="addTrackBtn" type="button" onClick={actions.addTrackBtn}>＋ 添加音轨</button>),
  arrangeMetronomeBtn: actions => (<button className="ghost-button" id="arrangeMetronomeBtn" type="button" aria-pressed="false" onClick={actions.arrangeMetronomeBtn}>
                      <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M7 3h6l3 14H4L7 3Zm0 8h6M10 3l-2 8" />
                      </svg>
                      节拍器
                    </button>),
  studioOpenInstruments: actions => (<button type="button" className="rail-instrument studio-open-instruments" id="studioOpenInstruments" aria-controls="studioInstrumentDrawer" onClick={actions.studioOpenInstruments}>打开音色库</button>),
  studioInstrumentSearch: actions => (<input type="search" id="studioInstrumentSearch" placeholder="搜索音色（如 DX7）…" onChange={actions.studioInstrumentSearch} />),
  demoBtn: actions => (<button className="text-button" id="demoBtn" type="button" onClick={actions.demoBtn}>载入示例旋律 <span>↗</span></button>),
  exportBtn: actions => (<button className="export-button" id="exportBtn" type="button" ref={initializeDisabled} onClick={actions.exportBtn}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 12v4h12v-4" />
            </svg>
            导出 MIDI
          </button>),
  loopBtn: actions => (<button className="ghost-button" id="loopBtn" type="button" aria-pressed="false" onClick={actions.loopBtn}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4 6h9.5L11 3.5M16 14H6.5L9 16.5M14 6l2 2-2 2M6 14l-2-2 2-2" />
              </svg>
              循环
            </button>),
  metronomeBtn: actions => (<button className="ghost-button" id="metronomeBtn" type="button" aria-pressed="false" onClick={actions.metronomeBtn}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M7 3h6l3 14H4L7 3Zm0 8h6M10 3l-2 8" />
              </svg>
              节拍器
            </button>),
  pitchViewBtn: actions => (<button className="active" id="pitchViewBtn" type="button" onClick={actions.pitchViewBtn}>音高</button>),
  waveViewBtn: actions => (<button id="waveViewBtn" type="button" onClick={actions.waveViewBtn}>波形</button>),
  sourcePlayBtn: actions => (<button className="source-play" id="sourcePlayBtn" type="button" aria-label="播放原始人声" onClick={actions.sourcePlayBtn}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 3 8 5-8 5V3Z" /></svg>
          </button>),
  sourceDeleteBtn: actions => (<button className="source-delete" id="sourceDeleteBtn" type="button" aria-label="移除录音" onClick={actions.sourceDeleteBtn}>×</button>),
  tempoInput: actions => (<input id="tempoInput" type="number" defaultValue="84" min="50" max="160" step="1" aria-label="速度 BPM" onChange={actions.tempoInput} />),
  scaleSnapBtn: actions => (<button className="scale-snap-toggle" id="scaleSnapBtn" type="button" aria-pressed="false" title="可选：把识别结果修正为调内音；默认保留半音" onClick={actions.scaleSnapBtn}>
            <i></i>识别调内音
          </button>),
  studioOpenAssistant: actions => (<button className="solid-action" id="studioOpenAssistant" type="button" onClick={actions.studioOpenAssistant}>AI 成曲</button>),
  keySummary: actions => (<button className="key-summary" id="keySummary" type="button" aria-label="查看调性分析" onClick={actions.keySummary}>
          <span className="key-summary-label">当前调性</span>
          <span className="key-summary-main">
            <strong id="headerKey">等待哼唱</strong>
            <i id="keyConfidenceDial" aria-hidden="true"></i>
          </span>
          <span className="key-summary-note" id="headerKeyNote">音高识别后自动填入</span>
        </button>),
  helpBtn: actions => (<button className="icon-button" id="helpBtn" type="button" aria-label="使用帮助" onClick={actions.helpBtn}>?</button>),
  authBtn: actions => (<button className="avatar" id="authBtn" type="button" aria-label="登录云端" onClick={actions.authBtn}>登录</button>),
  saveProjectBtn: actions => (<button className="save-project-button" id="saveProjectBtn" type="button" ref={initializeDisabled} onClick={actions.saveProjectBtn}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 3.5h10.5l1.5 1.5v11H4v-12.5ZM7 3.5v4h6v-4M7 16v-5h6v5" />
            </svg>
            保存作品
          </button>),
  worksSaveBtn: actions => (<button className="solid-action" id="worksSaveBtn" type="button" onClick={actions.worksSaveBtn}>保存当前旋律</button>),
  worksNewBtn: actions => (<button className="outline-action" id="worksNewBtn" type="button" onClick={actions.worksNewBtn}>＋ 新建作品</button>),
  helpDialog: actions => (<dialog className="help-dialog" id="helpDialog" onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <button className="dialog-close" id="helpCloseBtn" onClick={actions.helpCloseBtn} type="button" aria-label="关闭">×</button>
      <p className="eyebrow"><span>HOW IT WORKS</span> / 30 SECONDS</p>
      <h2>从一句哼唱开始</h2>
      <ol>
        <li><b>01</b><span><strong>捕捉</strong>点击录音键哼唱 5–20 秒，或上传已有的人声音频。</span></li>
        <li><b>02</b><span><strong>识别</strong>音高曲线会实时出现；停止后自动计算主音、调式和音阶。</span></li>
        <li><b>03</b><span><strong>配器</strong>选择喜欢的乐器音色，试听、调整速度、导出 MIDI。</span></li>
      </ol>
      <p className="dialog-tip">提示：用“嘟”或“啦”保持单音哼唱，识别效果最好。建议佩戴耳机以避免伴奏串音。</p>
    </dialog>),
  scoreFont: actions => (<select id="scoreFont" onChange={actions.scoreTypography}><option value="kai">楷体</option><option value="song">宋体</option><option value="sans">黑体</option></select>),
  scoreFontSize: actions => (<select id="scoreFontSize" defaultValue="100" onChange={actions.scoreTypography}><option value="85">85%</option><option value="100">100%</option><option value="115">115%</option><option value="130">130%</option><option value="150">150%</option></select>),
  scoreTitleFont: actions => (<select id="scoreTitleFont" onChange={actions.scoreTypography}></select>),
  scoreComposerFont: actions => (<select id="scoreComposerFont" onChange={actions.scoreTypography}></select>),
  scoreLyricistFont: actions => (<select id="scoreLyricistFont" onChange={actions.scoreTypography}></select>),
  scoreTempo: actions => (<input id="scoreTempo" type="number" min="10" max="400" step="1" placeholder="BPM" onChange={actions.scoreTempo} />),
  scorePreviewTempo: actions => (<input id="scorePreviewTempo" type="number" min="10" max="400" step="1" aria-label="数字乐谱起始 BPM" onChange={event => actions.scorePreviewTempo?.(event.currentTarget.value)} />),
  scoreXmlAttachment: actions => (<input id="scoreXmlAttachment" type="file" accept=".musicxml,.xml" hidden onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; actions.scoreXmlAttachment?.(file); }} />),
  playBtn: actions => (<button className="play-button" id="playBtn" type="button" aria-label="播放旋律" ref={initializeDisabled} onClick={actions.play}>
              <svg className="play-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8.5 5.3 19 12 8.5 18.7V5.3Z" />
              </svg>
              <svg className="pause-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5h3v14H8zm5 0h3v14h-3z" />
              </svg>
            </button>),
  recordBtn: actions => (<button className="record-button" id="recordBtn" type="button" aria-label="开始录音" onClick={actions.record}>
            <span className="record-core">
              <svg className="mic-icon" viewBox="0 0 28 28" aria-hidden="true">
                <rect x="10" y="4" width="8" height="13" rx="4" />
                <path d="M7 13.5a7 7 0 0 0 14 0M14 20.5V24M10 24h8" />
              </svg>
              <svg className="stop-icon" viewBox="0 0 28 28" aria-hidden="true">
                <rect x="8" y="8" width="12" height="12" rx="2" />
              </svg>
            </span>
          </button>),
  studioRefreshInputs: actions => (<button type="button" id="studioRefreshInputs" onClick={actions.refresh}>选择麦克风或音频接口</button>),
  uploadBtn: actions => (<button className="upload-button" id="uploadBtn" type="button" onClick={actions.chooseFile}>
          <svg viewBox="0 0 22 22" aria-hidden="true">
            <path d="M11 15V3m0 0L7 7m4-4 4 4M4 13v5h14v-5" />
          </svg>
          <span>
            <strong>上传音频 / 视频</strong>
            <small>MP3、WAV、M4A、MP4、MOV · 分析前 45 秒</small>
          </span>
          <b>＋</b>
        </button>),
  audioInput: actions => (<input id="audioInput" type="file" accept="audio/*,video/mp4,video/quicktime,.mp4,.mov,.m4a,.aac,.wav,.mp3,.flac,.ogg,.aiff,.aif" hidden onChange={event => { actions.upload?.(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />),
  labInstrumentSearch: actions => (<input id="labInstrumentSearch" type="search" placeholder="搜索乐器" autoComplete="off" onChange={actions.filter} />),
  labInstrumentFamily: actions => (<select id="labInstrumentFamily" onChange={actions.filter}>
                  <option value="all">全部乐器</option>
                  <option value="keys">键盘与槌击</option>
                  <option value="strings">吉他与弦乐</option>
                  <option value="bass">贝斯</option>
                  <option value="winds">管乐</option>
                  <option value="synth">合成器</option>
                  <option value="drums">鼓组</option>
                  <option value="other">其他</option>
                </select>),
  labTonic: actions => (<select id="labTonic" aria-label="实验室主音" onChange={actions.key}></select>),
  labScaleMode: actions => (<select id="labScaleMode" aria-label="实验室调式" onChange={actions.key}><option value="major">自然大调</option><option value="minor">自然小调</option><option value="dorian">多利亚</option><option value="chromatic">半音阶</option></select>),
  labOctave: actions => (<select id="labOctave" aria-label="演奏键盘音域" onChange={event => actions.octave?.(Number(event.currentTarget.value))}></select>),
  labChordShape: actions => (<select id="labChordShape" aria-label="和弦指法" onChange={actions.chord}><option value="">请选择和弦</option><optgroup label="三和弦"><option value="major">大三</option><option value="minor">小三</option><option value="dim">减三</option><option value="aug">增三</option></optgroup><optgroup label="七和弦"><option value="7">属七</option><option value="m7">小七</option><option value="maj7">大七</option><option value="mMaj7">小大七</option><option value="m7b5">半减七</option><option value="dim7">减七</option></optgroup></select>),
  labChordPlay: actions => (<button type="button" className="outline-action" id="labChordPlay" ref={initializeDisabled} onClick={actions.previewChord}>试听和弦</button>),
};

export function mountAudioControls(actions: Partial<AudioControlActions>, scope: ParentNode = document) {
  for (const host of scope.querySelectorAll<HTMLElement>('[data-audio-control]')) {
    const id = host.dataset.audioControl ?? '';
    if (id.startsWith('score') !== Boolean(actions.scoreTypography)) continue;
    const render = audioControls[id];
    if (render && !roots.has(host)) display(host, render(actions));
  }
}


export function renderSamplePack(
  host: HTMLElement, name: string, names: string[], instruments: Instrument[],
  current: string, select: (id: string) => void,
) {
  display(host, <>
    <summary><strong>{name} 音色包</strong><span>{instruments.length} 个音色</span><small>{names.join("、")}</small></summary>
    <div className="lab-instrument-list">
      {instruments.map(instrument => (
        <button key={instrument.id} type="button" className="lab-instrument-button"
          data-lab-instrument={instrument.id} aria-pressed={instrument.id === current}
          onClick={() => select(instrument.id)}>
          <span className="rail-icon" dangerouslySetInnerHTML={{__html:instrument.icon}} />
          <strong>{instrument.name}</strong>
        </button>
      ))}
    </div>
  </>);
}

type HarmonyItem = {pitchClass: number; name: string; detected: boolean; symbol: string};

export function renderStudioHarmony(
  host: HTMLElement, notes: HarmonyItem[], chords: boolean,
  preview: (index: number, chord: boolean, button: HTMLButtonElement) => void,
) {
  if (!notes.length) {
    display(host, chords ? null : Array.from({length:7}, (_,index) => <span key={index}>—</span>));
    return;
  }
  display(host, <>
    {chords && <small>调内和弦 · 点击试听</small>}
    {notes.map((note, index) => (
      <button key={note.pitchClass} type="button"
        className={[(index === 0 ? "root" : ""), (!chords && note.detected ? "detected" : "")].filter(Boolean).join(" ")}
        data-pitch-class={chords ? undefined : note.pitchClass} data-harmony-degree={index}
        aria-label={chords ? "试听和弦 " + note.symbol : "试听单音 " + note.name}
        onClick={event => preview(index, chords, event.currentTarget)}>
        {chords ? <><span>{note.name}</span><b>{note.symbol}</b></> : note.name}
      </button>
    ))}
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

export function renderRhythmHits(host: HTMLElement, hits: { start: number }[], busy: boolean, assign: (index: number) => void) {
  display(host, hits.map(({start},index) => (
    <button key={index} type="button" data-rhythm-index={index} disabled={busy} onClick={() => assign(index)}>
      {start.toFixed(2)}s ＋补音高
    </button>
  )));
}

function ChannelPages({select}: {select?: (section:string) => void}) {
  const [current,setCurrent] = useState("basic");
  const pages = [["basic","基础"],["eq","EQ"],["compressor","压缩"]];
  return pages.map(([section,label]) => (
    <button type="button" key={section} data-channel-page={section} aria-pressed={current === section}
      onClick={() => { setCurrent(section); select?.(section); }}>{label}</button>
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
      {fields.map(({key,label,unit,step,min,max,log}) => (
        <label className="channel-field" key={key}>
          <span>{label}<output data-channel-value={key} /></span>
          <input type="range" data-channel-range={key} min={log?0:min} max={log?1000:max} step={log?1:step} aria-label={label}
            onInput={event => update(key,toValue(key,event.currentTarget.value))} />
          <span className="channel-precise">
            <input type="number" data-channel-number={key} min={min} max={max} step={step} aria-label={label+"精确值"}
              onBlur={event => { const value=event.currentTarget.value; if (value!=="") update(key,Number(value),true); }}
              onKeyDown={event => { if (event.key==="Enter") event.currentTarget.blur(); }} />
            <small>{unit}</small>
          </span>
        </label>
      ))}
    </fieldset>
  )));
}

export function mountDx7LabControls(bank:HTMLElement, search:HTMLElement, add:HTMLElement, refresh:()=>void, addTrack:()=>void) {
  display(bank,<select id="dx7LabBank" onChange={refresh}></select>);
  display(search,<input type="search" id="dx7LabSearch" placeholder="搜索音色" autoComplete="off" onInput={refresh} />);
  display(add,<button type="button" id="labUseInArrangement" className="primary-button" onClick={addTrack}>＋ 将当前音色加入编曲</button>);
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
  if (host && !roots.has(host)) display(host, audioControls[id](actions));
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
  return <button className={className} type="button" data-midi-connect="" onClick={()=>void window.MeldConnectMidi?.()}>
    {count ? `MIDI 已连接 · ${count} 台` : "连接 MIDI 键盘"}
  </button>;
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
export function renderPerformanceKeys(host:HTMLElement, keys:PerformanceKey[], actions:PerformanceKeyActions) {
  display(host,keys.map(({midi,left,note,chord,shortcut,symbol}) => (
    <button type="button" key={midi} className={`performance-key ${left===undefined?"white":"black"}`}
      data-perform-midi={midi} style={left===undefined?undefined:{left:`${left}%`}}
      aria-label={`演奏 ${note}${chord?" · "+chord:""}`} title={chord||note} {...performancePointer(midi,actions)}>
      <small className="performance-shortcut">{shortcut}</small><span className="performance-note">{note}</span>
      <b className="piano-chord-label">{symbol}</b>
    </button>
  )));
}
export function renderPerformancePads(host:HTMLElement, keys:{midi:number; name:string; key:string}[], actions:PerformanceKeyActions) {
  display(host,keys.map(({midi,name,key}) => (
    <button type="button" key={midi} className="drum-pad" data-perform-midi={midi} aria-label={"演奏"+name}
      {...performancePointer(midi,actions)}>
      <strong>{name}</strong><span>{key}</span><small>MIDI {midi}</small>
    </button>
  )));
}

export function mountTimelinePanelButtons(host: HTMLElement, toggle: (id:string)=>void) {
  const panels = [["transcriptionPanel","音频转 MIDI"],["stemPanel","原声分离"],["materialLibraryDetails","素材库房"]];
  return (active?: string) => display(host,panels.map(([id,name])=>(
    <button key={id} type="button" data-timeline-panel={id} aria-controls={id} aria-expanded={active===id}
      onClick={()=>toggle(id)}>{name}</button>
  )));
}
