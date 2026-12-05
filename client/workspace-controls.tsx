import { Fragment } from 'react';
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
export function renderScoreKeys(host: HTMLElement,keys: ScoreKey[]) {
  display(host,keys.map(item=><button key={item.midi} type="button" data-midi={item.midi}
    data-shortcut={item.shortcut} aria-keyshortcuts={item.shortcut} aria-label={item.pitch} title={item.title}
    className={item.sharp?'score-black-key':'score-white-key'} style={item.sharp?{left:`${item.left}%`}:undefined}>
    {item.caption&&<span>{item.caption}</span>}
  </button>));
}

type Project = {
  id:string; title:string; memo?:string; color:string; instrumentName:string; keyLabel:string;
  tempo:number; date:string; noteCount:number; canPreview:boolean; wave?:{line:string;area:string};
};
export function renderWorks(host: HTMLElement, projects: Project[]) {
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
      <button type="button" data-project-action="preview" aria-pressed={false} title="试听最多 12 秒的已保存音符" disabled={!item.canPreview}>试听音符</button>
      <button className="project-open" type="button" data-project-action="open">继续创作</button>
      <button type="button" data-project-action="export-midi" disabled={!item.noteCount}>导出 MIDI</button>
      <button type="button" data-project-action="rename">重命名</button>
      <button type="button" data-project-action="duplicate">复制</button>
      <button className="project-delete" type="button" data-project-action="delete">删除</button>
    </div>
  </article>));
}

export function renderPitchNodes(host: HTMLElement,count: number) {
  display(host,Array.from({length:count},(_,index)=><Fragment key={index}>
    <button type="button" className="note-body-handle" data-note-index={index} data-edit-action="move" />
    <button type="button" className="note-pitch-handle" data-note-index={index} data-edit-action="pitch">
      <span className="pitch-handle-stem" aria-hidden="true" /><span className="pitch-handle-dot" aria-hidden="true">↕</span>
    </button>
    <button type="button" className="note-length-handle" data-note-index={index} data-edit-action="resize">↔</button>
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


export function renderDx7LabVoices(host: HTMLElement,voices:Array<{id:string;label:string;bank:string;slot:number}>,selected:string) {
  display(host,voices.map(voice=><button key={voice.id} type="button"
    className={`lab-dx7-voice${voice.id===selected?' active':''}`} data-lab-instrument={voice.id} aria-pressed={voice.id===selected}>
    <strong>{voice.label}</strong><small>{voice.bank} · {String(voice.slot).padStart(2,'0')}</small>
  </button>));
}

export function renderTrackInstrumentChoices(host: HTMLElement,items:Array<Instrument & {color:string}>,current?:string) {
  display(host,items.map(item=><button key={item.id} type="button" data-track-instrument={item.id}
    aria-current={item.id===current?true:undefined} style={{'--choice-color':item.color} as CSSProperties}>
    <span aria-hidden="true" dangerouslySetInnerHTML={{__html:item.icon}} />
    <strong>{item.name}</strong>
    <small>{item.id===current?'当前音色 · ':''}{item.custom?'我的音色':item.en??''}</small>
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

export function renderMaterials(host:HTMLElement,items:MaterialCard[],selected:string|null,formatTime:(seconds:number)=>string) {
 display(host,items.map(item=><button key={item.id} type="button" className={`material-card${item.id===selected?' selected':''}`}
   data-material-id={item.id} aria-pressed={item.id===selected}>
   <span className="material-card-type">{item.audio?'原声 + 素材':'旋律素材'}{item.deletedAt?' · 回收站':''}</span>
   <strong>{item.name}</strong><MaterialWave item={item} />
   <small>{item.audio?`原声 ${formatTime(item.audio.duration)} · `:''}{item.notes.length} 音符 · {item.bpm} BPM · {item.instrumentName}</small>
 </button>));
}

export function renderPlacedClips(host:HTMLElement,clips:Array<{id:string;name:string;time:string}>,locked:boolean) {
 display(host,clips.map(clip=><span key={clip.id} className="placed-audio-clip">{clip.name} · {clip.time} 起
  <button type="button" data-remove-audio={clip.id} aria-label={`移除原声片段 ${clip.name}`} disabled={locked}>×</button>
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

export function renderAdminMetrics(host:HTMLElement,rows:Array<[string,string]>) {
 display(host,rows.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>));
}

export function renderAdminUsageRows(host:HTMLElement,rows:Array<{label:string;values:string[]}>) {
 display(host,rows.map(({label,values})=><tr key={label}><th scope="row">{label}</th>
  {values.map((value,i)=><td key={i}>{value}</td>)}
 </tr>));
}

export function renderAdminAnnouncements(host:HTMLElement,posts:Array<{id:number;title:string;body:string;date:string;iso:string;withdrawn:boolean}>,withdraw:(id:number)=>void) {
 display(host,posts.length?posts.map(post=><article key={post.id}>
   <h4>{post.title}</h4><time dateTime={post.iso}>{post.date}</time><p>{post.body}</p>
   {post.withdrawn?<small>已撤回</small>:<button type="button" onClick={()=>withdraw(post.id)}>撤回</button>}
 </article>):<p>暂无公告</p>);
}

