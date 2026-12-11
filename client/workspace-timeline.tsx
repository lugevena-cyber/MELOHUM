import { memo } from 'react';
import type { CSSProperties,MouseEvent,KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { createStore, useStore } from 'zustand';
import type { StoreApi } from 'zustand';
import { regions, visiblePeaks } from './timeline-regions';
import type { TrackDragView } from './track-drag';
import { useAiSelected } from './timeline-selection';
import { usePerformancePanel, useRecordingLock } from './workspace-performance';

type Note = {midi: number; start: number; duration: number; timelineRegion?: string};
type Clip = {id: string; start: number; duration: number; offset?: number; peaks?: number[]; timelinePeakStart?: number; timelinePeakDuration?: number};
type Draft = {id: string; start: number; duration: number};
type Track = {
  id: string; name: string; color: string; volume: number; muted?: boolean; solo?: boolean;
  notes: Note[]; audioClips?: Clip[]; midiDrafts?: Draft[]; instrumentName?: string;
};
type TrackView = {track: Track; instrument: { name: string; icon: string }};
type Timeline = {duration: number; baseBpm: number; bpm: number};
type RulerTick = {position: number; measure: number; time: string};
type Region = ReturnType<typeof regions>[number];
type ClipSelection = {trackId: string; index: number; key: string};
const trackRegions = (track: Track, scale: Timeline) =>
  regions(track.notes, track.audioClips ?? [], 240 / scale.baseBpm, scale.baseBpm / scale.bpm, track.midiDrafts);
const regionKey = (track: Track, region: Region, index: number) => {
  const id = region.kind === "audio" ? track.audioClips?.[region.index]?.id : region.id;
  return `${region.kind}:${region.start}:${region.end}:${index}:${id ?? ""}`;
};
const colorPreview = createStore<Record<string,string>>(()=>({}));
export function previewTimelineColor(id:string,value:string) { colorPreview.setState({[id]:value}); }
const useTrackColor=(track:Track)=>useStore(colorPreview,state=>state[track.id]??track.color);
const color = (value: string)=>/^#[0-9a-f]{6}$/i.test(value)?value:'#9b8cff';
const paint = (value: string)=>({'--track-color':color(value)} as CSSProperties);

type TrackControls = {
  edit: (id: string) => void;
  arm: (id: string) => void;
  rename: (id: string) => void;
  effects: () => void;
  voice: (id: string, button: HTMLButtonElement) => void;
  delete: (id: string) => void;
  mix: (id: string, kind: "mute" | "solo") => void;
  color: (id: string, value: string) => void;
  saveColor: () => void;
  volume: (id: string, value: number) => void;
  fill: (id: string) => void;
};

function TrackHeader({ row, index, selected, sorting, dropTarget, sort, controls, selectRow }: {row: TrackView; index: number; selected: boolean; sorting:boolean; dropTarget:boolean; sort:(id:string,delta:number)=>void; controls:TrackControls; selectRow:(id:string,restartLoop:boolean)=>void}) {
  const {track,instrument}=row;
  const {id,name}=track;
  const aiSelected = useAiSelected(id);
  const armed = usePerformancePanel(state => state.trackId === id);
  const preparing = usePerformancePanel(state => state.preparing);
  const locked = useRecordingLock();
  return <div className={`arrange-track-header${selected?' selected':''}${aiSelected?' ai-selected':''}${sorting?' layout-dragging':''}${dropTarget?' track-drop-target':''}`} data-track-id={id} style={paint(useTrackColor(track))}
    onClickCapture={event=>selectRow(id,!(event.target as Element).closest('[data-track-mute],[data-track-solo],[data-track-delete]'))}>
    <button className="arrange-track-number track-order-grip" type="button" data-track-drag={id} onKeyDown={(event:KeyboardEvent<HTMLButtonElement>)=>{if(event.key==="ArrowUp"||event.key==="ArrowDown"){event.preventDefault();sort(id,event.key==="ArrowUp"?-1:1);}}} aria-label={`上下拖动排序 ${name}`} title="拖动排序；方向键上下移动">⇅<small>{String(index+1).padStart(2,'0')}</small></button>
    <button className="arrange-track-icon" type="button" data-track-timbre={id} disabled={locked} onClick={event => controls.voice(id, event.currentTarget)} aria-haspopup="dialog" aria-label={`更换 ${name} 音色`} title={`更换音色 · ${instrument.name}`} dangerouslySetInnerHTML={{__html:instrument.icon}} />
    <button className="arrange-track-copy" type="button" data-select-track="" aria-pressed={selected}>
      <strong>{name}</strong>
      <small>{track.audioClips?.length&&!track.notes.length?'原声录音':track.instrumentName||instrument.name}</small>
    </button>
    <input className="arrange-track-color" type="color" key={color(track.color)} defaultValue={color(track.color)} data-track-color={id} onInput={event => controls.color(id,event.currentTarget.value)} onChange={controls.saveColor} aria-label={`更换 ${name} 轨道颜色`} title="更换轨道颜色" />
    <div className="arrange-track-buttons">
      <button type="button" data-track-edit={id} onClick={() => controls.edit(id)}>编辑</button>
      <button type="button" data-track-rename={id} onClick={() => controls.rename(id)} title="重命名音轨" aria-label={`重命名 ${name}`}>✎</button>
      <button type="button" data-track-arm={id} onClick={() => controls.arm(id)} aria-label={`选择录制 ${name}`} aria-pressed={armed}>R</button>
      <button type="button" data-track-mute={id} disabled={preparing} onClick={() => controls.mix(id, "mute")} className={track.muted?'active':''} aria-label={`静音 ${name}`}>M</button>
      <button type="button" data-track-solo={id} disabled={locked || !(track.notes.length || track.audioClips?.length)} onClick={() => controls.mix(id, "solo")} className={track.solo?'active':''} aria-label={`独奏试听 ${name}`} aria-pressed={Boolean(track.solo)} title="独奏试听 · 同时只听一轨">S</button>
      <button type="button" data-track-fx={id} onClick={controls.effects} aria-label={`调整 ${name}通道效果`}>FX</button>
      <button type="button" data-track-delete={id} disabled={locked} onClick={() => controls.delete(id)} aria-label={`删除 ${name}`}>×</button>
    </div>
    <label className="arrange-volume"><span>音量</span>
      <input type="range" key={track.volume} min={0} max={100} defaultValue={track.volume} data-track-volume={id} onInput={event => controls.volume(id,Number(event.currentTarget.value))} aria-label={`${name}音量`} />
    </label>
  </div>;
}

function Preview({notes,audio,duration}: {notes: Note[]; audio?: Clip; duration: number}) {
  if (audio) {
    const width=984;
    const peaks=visiblePeaks(audio);
    return <svg className="arrange-clip-wave audio-clip-wave" viewBox="0 0 1000 54" preserveAspectRatio="none" aria-hidden="true">
      <rect x={8} y={2} width={width} height={49} rx={4} />
      <g>{peaks.map((peak,i)=><path key={i} d={`M${8+(i+.5)*width/peaks.length} ${27-peak*20}v${Math.max(1,peak*40)}`} />)}</g>
    </svg>;
  }
  if (!notes.length) return null;
  const stride=Math.max(1,Math.ceil(notes.length/400));
  const preview=notes.filter((_,i)=>i%stride===0||i===notes.length-1);
  const min=Math.min(38,...preview.map(note=>note.midi));
  const spread=Math.max(8,Math.max(50,...preview.map(note=>note.midi+3))-min);
  const x=(time: number)=>8+time/duration*984;
  const path=preview.map(note=>`M ${x(note.start).toFixed(1)} ${(47-(note.midi-min)/spread*34).toFixed(1)} H ${Math.max(x(note.start)+2,x(note.start+note.duration)).toFixed(1)}`).join(' ');
  return <svg className="arrange-clip-wave" viewBox="0 0 1000 54" preserveAspectRatio="none" aria-hidden="true"><path d={path} vectorEffect="non-scaling-stroke" /></svg>;
}

const TrackLane = memo(function TrackLane({track,timeline,selected,selectedClip,scissors,preview,menu,click,doubleClick,fill,selectRow}: {track: Track; timeline: Timeline; selected: boolean; selectedClip?:string; scissors:boolean; preview?:Extract<TrackDragView,{kind:'shift'}>; menu:(event:MouseEvent)=>void;click:(event:MouseEvent)=>void;doubleClick:(event:MouseEvent)=>void; fill:TrackControls["fill"];selectRow:(id:string,restartLoop:boolean)=>void}) {
  const {duration}=timeline;
  const {id,name}=track;
  const aiSelected = useAiSelected(id);
  const clips=track.audioClips??[];
  const items=trackRegions(track,timeline);
  const left=items.length?`clamp(2px, calc(${Math.max(...items.map(item=>item.end))/duration*100}% + 3px), calc(100% - 24px))`:'calc(100% - 24px)';
  const handles=<><span className="timeline-trim" data-region-edge="start" title="拖动裁剪左边" /><span className="timeline-trim" data-region-edge="end" title="拖动裁剪右边" /></>;
  return <div onContextMenu={menu} onClickCapture={()=>selectRow(id,true)} onClick={click} onDoubleClick={doubleClick} className={`arrange-lane${selected?' selected':''}${aiSelected?' ai-selected':''}${scissors?' timeline-scissors':''}${preview?' layout-dragging':''}`} data-track-id={id} style={paint(useTrackColor(track))}>
    {!items.length&&<div className="arrange-clip empty"><div className="arrange-clip-heading"><span>{name}</span></div><button className="arrange-fill-track" type="button" data-fill-track={id} onClick={() => fill(id)}>填入当前旋律</button></div>}
    {items.map((item,index)=>{
      const start=Math.min(item.start/duration*100,99.6),end=Math.min(item.end/duration*100,100);
      const style:CSSProperties={left:`${start}%`,width:`${Math.max(.4,end-start)}%`};
      const notes=item.kind==='midi'?item.indices.map(i=>({...track.notes[i],start:track.notes[i].start-item.start})):[];
      const key = regionKey(track,item,index);
      if (preview?.regionKey===key) {
        if (preview.trim) {
          const {edge,percent}=preview.trim;
          style.clipPath=edge==='start'?`inset(0 0 0 ${percent}%)`:`inset(0 ${percent}% 0 0)`;
        } else if (preview.offset!==undefined) style.transform=`translateX(${preview.offset}px)`;
      }
      return <div key={key} className={`arrange-clip timeline-region${item.kind==='empty'?' draft-region':track.muted?' muted':''}${key===selectedClip?' timeline-region-selected':''}`}
        data-track-shift={id} data-timeline-region={index} data-region-key={key} style={style}>
        {item.kind==='empty'?
          <button type="button" data-region-edit="" aria-label={`编辑 ${name} 的空片段`} title="打开钢琴卷帘">空片段</button>:
          <>
            <div className="arrange-clip-heading"><span>{name}</span><small>{notes.length?`${notes.length} 音符`:'原声'}</small></div>
            <Preview notes={notes} audio={item.kind==='audio'?clips[item.index]:undefined} duration={item.end-item.start} />
          </>}
        {handles}
        {item.kind!=='empty'&&<div className="track-region-actions">
          <button type="button" className="track-shift-grip" title="左右拖动此片段" aria-label={`移动片段 ${name}`}>↔</button>
          <button type="button" data-region-split="" title="在播放指针处分割" aria-label={`分割片段 ${name}`}>✂</button>
        </div>}
      </div>;
    })}
    <button className="track-region-add" type="button" data-region-add={id} style={{left}} title="在同轨下一小节添加空片段" aria-label={`向 ${name} 添加片段`}>＋</button>
  </div>;
});

type TimelineView = {
  rows: TrackView[];
  scale?: Timeline;
  ticks: RulerTick[];
  projectId?: string | null;
  clip: ClipSelection | null;
  scissors: boolean;
  preview: TrackDragView|null;
};

export function mountTimeline(headers: HTMLElement, lanes: HTMLElement, ruler: HTMLElement, selection: StoreApi<{trackId:string|null}>,actions:{sort:(id:string,delta:number)=>void;menu:(event:MouseEvent)=>void;click:(event:MouseEvent)=>void;doubleClick:(event:MouseEvent)=>void;controls:TrackControls;selectRow:(id:string,restartLoop:boolean)=>void}) {
  const store=createStore<TimelineView>(()=>({rows:[],ticks:[],clip:null,scissors:false,preview:null}));
  function validateClip(clip: ClipSelection | null, rows: TrackView[], scale: Timeline) {
    if (!clip) return null;
    const track = rows.find(row => row.track.id === clip.trackId)?.track;
    if (!track) return null;
    const region = trackRegions(track,scale)[clip.index];
    return region && regionKey(track,region,clip.index) === clip.key ? clip : null;
  }
  function Headers() {
    const rows=useStore(store,state=>state.rows);
    const order=useStore(store,state=>state.preview?.kind==='order'?state.preview:undefined);
    const selected=useStore(selection,state=>state.trackId);
    return rows.map((row,index)=><TrackHeader key={row.track.id} row={row} index={index} sorting={Boolean(order)} dropTarget={order?.targetId===row.track.id} sort={actions.sort} controls={actions.controls} selectRow={actions.selectRow} selected={row.track.id===selected}/>);
  }
  function Lanes() {
    const {rows,scale,clip,scissors,preview}=useStore(store);
    const selected=useStore(selection,state=>state.trackId);
    if(!scale)return null;
    return rows.map(({track})=><TrackLane key={track.id} track={track} timeline={scale} menu={actions.menu} click={actions.click} doubleClick={actions.doubleClick} fill={actions.controls.fill} selectRow={actions.selectRow} selected={selected===track.id} selectedClip={clip?.trackId===track.id?clip.key:undefined} scissors={scissors} preview={preview?.kind==='shift'&&preview.trackId===track.id?preview:undefined}/>);
  }
  function Ruler() {
    const ticks=useStore(store,state=>state.ticks);
    return ticks.map(({position,measure,time})=><span key={measure} className={position>=87?'ruler-trailing':undefined}
      style={{left:`${position}%`}}><b>{measure}</b><small>{time}</small></span>);
  }
  const headerRoot=createRoot(headers),laneRoot=createRoot(lanes),rulerRoot=createRoot(ruler);
  flushSync(()=>{
    headerRoot.render(<Headers/>);
    laneRoot.render(<Lanes/>);
    rulerRoot.render(<Ruler/>);
  });
  return {
    render(rows: TrackView[], scale: Timeline, ticks: RulerTick[], projectId: string|null) {
      flushSync(()=>{
        if(Object.keys(colorPreview.getState()).length)colorPreview.setState({},true);
        store.setState(previous=>({
        rows:rows.map(row=>({...row,track:{...row.track}})),scale,ticks,projectId,
        clip:previous.projectId===projectId?validateClip(previous.clip,rows,scale):null,
        }));
      });
    },
    updateLane(track: Track) {
      flushSync(()=>store.setState(previous=>{
        if (!previous.scale) return previous;
        const rows = previous.rows.map(row=>row.track.id===track.id?{...row,track:{...track}}:row);
        return {rows,clip:validateClip(previous.clip,rows,previous.scale)};
      }));
    },
    selectClip(element: HTMLElement|null) {
      const {rows,scale,clip} = store.getState();
      const {trackShift,regionKey: key,timelineRegion} = element?.dataset ?? {};
      const next = scale && trackShift && key && timelineRegion !== undefined
        ? validateClip({trackId:trackShift,index:Number(timelineRegion),key},rows,scale)
        : null;
      if (clip?.trackId !== next?.trackId || clip?.key !== next?.key) store.setState({clip:next});
    },
    getSelectedClip: () => store.getState().clip,
    setDragPreview: (preview: TrackDragView|null) => store.setState({preview}),
    setScissors: (scissors: boolean) => store.setState({scissors}),
  };
}
