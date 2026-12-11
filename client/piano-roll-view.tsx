import { useState } from 'react';
import { createStore,useStore } from 'zustand';
import type { StoreApi } from 'zustand';
import { Fragment, memo } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { harmonyAt, harmonyData, harmonyReference, inScale, isMidi, key, label, names } from './piano-roll-core';
import type { PianoRollNote } from './piano-roll-core';

type Scale = ReturnType<typeof key>;
type Scene = {
  clipId: string;
  from: number;
  duration: number;
  rows: readonly number[];
  rowHeight: number;
  drumRows: boolean;
  audition: boolean;
  scale: Scale;
  laneNames?: Readonly<Record<number, string>> | null;
  left: number;
  width: number;
  w: number;
  h: number;
  x: (time: number) => number;
  y: (midi: number) => number;
  notes: ReadonlyArray<{ n: PianoRollNote; i: number }>;
  selected: number;
};
export type RollField="pitch"|"slide"|"start"|"duration";
export type RollPresentation={title:string;tool:RollTool;locked:boolean;grid:boolean;status:string;canUndo:boolean;canRedo:boolean;
  canFit:boolean;windowStart:number;windowLength:number;externalWindow:boolean;right:number;
  inspector?:{pitches:Array<{midi:number;name:string}>;selectedMidi:number;start:number;duration:number;slide:string;hideSlide:boolean}};
type Playback={time:number;highlighted:ReadonlySet<number>};
const initialView:RollPresentation={title:"音符编辑",tool:"move",locked:false,grid:false,status:"",canUndo:false,canRedo:false,
  canFit:false,windowStart:0,windowLength:4,externalWindow:false,right:0};

const tools = [['move','移动'],['draw','画音符'],['pan','浏览']] as const;
export const spans = [1,2,4,8,16,32,64];

const RollKeyboard = memo(function RollKeyboard({scene,playback}: {scene:Scene;playback:StoreApi<Playback>}) {
  const sounding=useStore(playback,state=>state.highlighted);
  const {rows, rowHeight, left, width, y, scale, audition, drumRows, laneNames} = scene;
  const harmony = drumRows ? null : harmonyData(scale);
  return rows.map(midi => {
    const yy = y(midi);
    const black = !drumRows && [1,3,6,8,10].includes(midi%12);
    const valid = drumRows || inScale(midi, scale);
    const info = harmonyAt(harmony, midi);
    const name = laneNames?.[midi] || info.note;
    const chord = info.chord && <text className="roll-key-harmony" x={5} y={yy+4} fontSize={9}>{info.chord}</text>;
    const keyWidth = black ? Math.round(left*(harmony ? .88 : .69)) : left-1;
    return <Fragment key={midi}>
      <rect x={left} y={yy-12} width={width} height={rowHeight} fill={valid?'#21332d':'#182622'} />
      <path d={`M${left} ${yy-12}H${left+width}`} stroke="#afc5b6" opacity={midi%12===0?.34:.12} />
      {audition ?
        <g className={`roll-audition-key${black?' black':''}${drumRows?' drum':''}${sounding.has(midi)?" midi-playing":""}`} data-roll-key={midi}>
          <title>{`试听 ${name}${info.chord?' · '+info.chord:''}`}</title>
          <rect className="roll-key-base" x={0} y={yy-12} width={left-1} height={rowHeight-1} />
          <rect className="roll-key-face" x={0} y={yy-12} width={keyWidth} height={rowHeight-1} rx={black?3:0} />
          <text x={keyWidth-6} y={yy+4} textAnchor="end" fontSize={12}>{name}</text>{chord}
        </g> :
        <g data-roll-pitch-label={midi} fill={black?'#d8e9dc':'#13251c'} className={sounding.has(midi)?"midi-playing":undefined}>
          <rect x={0} y={yy-12} width={left-1} height={rowHeight-1} fill={black?'#30433c':'#bfd0c2'} />
          <text x={left-5} y={yy+4} textAnchor="end" fontSize={12}>{name}</text>{chord}
        </g>}
    </Fragment>;
  });
}, ({scene:a}, {scene:b})=>a.rowHeight===b.rowHeight&&a.left===b.left&&a.width===b.width&&
  a.scale.tonic===b.scale.tonic&&a.scale.mode===b.scale.mode&&a.audition===b.audition&&
  a.drumRows===b.drumRows&&a.laneNames===b.laneNames&&a.rows.length===b.rows.length&&a.rows.every((row,i)=>row===b.rows[i]));

export type RollActions = {
  pointerDown(event:PointerEvent):void;
  pointerMove(event:PointerEvent):void;
  pointerEnd(event:PointerEvent,cancel:boolean):void;
  doubleClick(event:MouseEvent):void;
  keyDown(event:KeyboardEvent):void;
  edit(field:RollField,value:string):void;
  changeKey(tonic:string,mode:string):void;
  remove():void;
  undo(forward?:boolean):void;
  fit():void;
  from(value:string):void;
  span(value:string):void;
  grid(checked:boolean):void;
  jump(direction:number):void;
};

function RollCanvas({scene,actions,playback}: {scene?: Scene; actions:RollActions;playback:StoreApi<Playback>}) {
  const a11y = {
    className:'editable-roll-canvas', tabIndex:0, role:'group', 'aria-label':'可编辑钢琴卷帘',
    onPointerDown:(event:React.PointerEvent<SVGSVGElement>)=>actions.pointerDown(event.nativeEvent),
    onPointerMove:(event:React.PointerEvent<SVGSVGElement>)=>actions.pointerMove(event.nativeEvent),
    onPointerUp:(event:React.PointerEvent<SVGSVGElement>)=>actions.pointerEnd(event.nativeEvent,false),
    onPointerCancel:(event:React.PointerEvent<SVGSVGElement>)=>actions.pointerEnd(event.nativeEvent,true),
    onLostPointerCapture:(event:React.PointerEvent<SVGSVGElement>)=>actions.pointerEnd(event.nativeEvent,true),
    onDoubleClick:(event:React.MouseEvent<SVGSVGElement>)=>actions.doubleClick(event.nativeEvent),
    onKeyDown:(event:React.KeyboardEvent<SVGSVGElement>)=>actions.keyDown(event.nativeEvent),
  };
  if (!scene) return <svg {...a11y} />;
  const {clipId, left, width, w, h, x, y, from, duration, notes, selected, drumRows} = scene;
  const divisions = width<440 ? 4 : 8;
  const ordered = [...notes].sort((a,b)=>Number(a.i===selected)-Number(b.i===selected));
  return <svg {...a11y} viewBox={`0 0 ${w} ${h}`} style={{height:h}}>
    <defs><clipPath id={clipId}><rect x={left} y={0} width={width} height={h-22} /></clipPath></defs>
    <RollKeyboard scene={scene} playback={playback} />
    {Array.from({length:divisions+1},(_,i)=><path key={i} d={`M${x(from+duration*i/divisions)} 0V${h-22}`} stroke="#b9cfbf" opacity=".22" />)}
    <g clipPath={`url(#${clipId})`}>
      {ordered.map(({n,i})=>{
        const xx=x(Math.max(from,n.start)), end=x(Math.min(from+duration,n.start+n.duration));
        const yy=y(n.midi), chosen=i===selected, noteWidth=Math.max(10,end-xx);
        const target=n.slideMidi, name=label(n.midi);
        return <g key={i} data-roll-index={i} aria-label={`${name} ${n.start.toFixed(3)} 秒`}>
          <rect x={xx} y={yy-9} width={noteWidth} height={18} rx={4} fill={chosen?'#d5f596':'#77b69c'}
            stroke={chosen?'#fff0bd':undefined} strokeWidth={chosen?2:undefined} />
          {!drumRows&&isMidi(target)&&target!==n.midi&&<path d={`M${x(n.start)} ${yy}L${x(n.start+n.duration)} ${y(target)}`} stroke="#ffbf9b" strokeWidth={2} pointerEvents="none" />}
          {noteWidth>=40&&<text x={xx+5} y={yy+4} fill="#12251c" fontSize={12} pointerEvents="none">{name}</text>}
          {chosen&&n.start+n.duration<=from+duration&&<rect data-roll-resize={i} x={xx+noteWidth-6} y={yy-10} width={12} height={20} rx={3} fill="#ffe2af" />}
        </g>;
      })}
    </g>
    <RollCursor scene={scene} playback={playback} />
  </svg>;
}

function RollCursor({scene,playback}:{scene:Scene;playback:StoreApi<Playback>}) {
 const time=useStore(playback,state=>state.time);
 const {from,duration,left,h,x}=scene;
 const visible=Number.isFinite(time)&&time>=from&&time<=from+duration;
 return <path data-roll-cursor="" d={"M"+(visible?x(time):left)+" 0V"+(h-22)} stroke="#ffac87" strokeWidth={2}
   visibility={visible?"visible":"hidden"} pointerEvents="none" />;
}

function RollNumber({value,commit,...props}:Omit<React.ComponentPropsWithoutRef<"input">,"value"> & {value:number;commit:(value:string)=>void}) {
 const [draft,setDraft]=useState<string|null>(null);
 return <input {...props} type="number" step={.01} value={draft??String(value)} onChange={event=>setDraft(event.currentTarget.value)}
   onBlur={event=>{const next=event.currentTarget.value;setDraft(null);if(next&&Number(next)!==value)commit(next);}}
   onKeyDown={event=>{if(event.key==="Enter")event.currentTarget.blur();}} />;
}

export type RollTool = typeof tools[number][0];
function RollView({directTonic,scene,view,onTool,actions,playback}: {directTonic:boolean;scene?:Scene;view:RollPresentation;
 onTool:(tool:RollTool)=>void;actions:RollActions;playback:StoreApi<Playback>}) {
  const {tool,locked,inspector}=view;
  const scale=scene?.scale??key();
  const drum=Boolean(scene?.drumRows);
  const harmony=drum?null:harmonyData(scale);
  const ticks=scene?(scene.width<440?4:8):0;
  const tonic=<label hidden={drum}>主音<select data-roll-tonic="" value={scale.tonic} disabled={locked||scale.mode==="chromatic"}
    onChange={event=>actions.changeKey(event.currentTarget.value,scale.mode)}>{names.map((name,i)=><option key={i} value={i}>{name}</option>)}</select></label>;
  return <>
    <div className="roll-toolbar">
      <strong data-roll-title="">{view.title}</strong>
      <div className="roll-tools" role="group" aria-label="编辑工具">
        {tools.map(([id,name])=><button key={id} type="button" disabled={locked} data-roll-tool={id} aria-pressed={id===tool} onClick={()=>onTool(id)}>{name}</button>)}
        <button type="button" data-roll-delete="" disabled={locked||!inspector} onClick={actions.remove}>删除</button>
        <button type="button" data-roll-undo="" disabled={locked||!view.canUndo} onClick={()=>actions.undo()}>撤销</button>
        <button type="button" data-roll-redo="" disabled={locked||!view.canRedo} onClick={()=>actions.undo(true)}>重做</button>
      </div>
      {directTonic&&tonic}
      <details><summary>音阶与吸附</summary><div className="roll-scale">
        {!directTonic&&tonic}
        <label hidden={drum}>调式<select data-roll-mode="" value={scale.mode} disabled={locked||drum} onChange={event=>actions.changeKey(String(scale.tonic),event.currentTarget.value)}>
          <option value="major">自然大调</option><option value="minor">自然小调</option><option value="dorian">多利亚</option><option value="chromatic">半音阶（自由音高）</option>
        </select></label>
        <button type="button" data-roll-fit-scale="" hidden={drum} disabled={locked||!view.canFit} onClick={actions.fit}>将本轨音符吸附到音阶</button>
        <label className="inline-check"><input type="checkbox" data-roll-grid="" checked={view.grid} disabled={locked} onChange={event=>actions.grid(event.currentTarget.checked)} />1/16 音符吸附</label>
      </div></details>
    </div>
    <div className="roll-window" hidden={view.externalWindow}>
      <button type="button" data-roll-prev="" onClick={()=>actions.jump(-1)}>上一段</button><button type="button" data-roll-next="" onClick={()=>actions.jump(1)}>下一段</button>
      <label>起点（秒）<RollNumber min={0} value={view.windowStart} data-roll-from="" disabled={locked} commit={actions.from} /></label>
      <label>显示范围<select data-roll-span="" onChange={event=>actions.span(event.currentTarget.value)} value={view.windowLength} disabled={locked}>{spans.map(span=><option key={span} value={span}>{span} 秒</option>)}</select></label>
    </div>
    {!directTonic&&<output className="harmony-reference" data-roll-harmony="" hidden={!harmony}>{harmonyReference(scale)}</output>}
    <div className="roll-ruler" aria-hidden="true" style={{paddingLeft:scene?.left,paddingRight:view.right}}>
      {scene&&Array.from({length:ticks+1},(_,i)=><span key={i}>{(scene.from+scene.duration*i/ticks).toFixed(2)}s</span>)}
    </div>
    <div className="roll-grid" data-tool={tool} tabIndex={0} aria-label="音高滚动区域"><RollCanvas scene={scene} actions={actions} playback={playback} /></div>
    <output className="roll-status" aria-live="polite">{view.status}</output>
    <div className="roll-inspector" hidden={!inspector}>
      <label>音高<select data-roll-pitch="" disabled={locked} value={inspector?.selectedMidi??""} onChange={event=>actions.edit("pitch",event.currentTarget.value)}>
        {inspector?.pitches.map(({midi,name})=><option key={midi} value={midi}>{name}</option>)}
      </select></label>
      <label>起点（秒）<RollNumber min={0} value={inspector?.start??0} data-roll-start="" disabled={locked} commit={value=>actions.edit("start",value)} /></label>
      <label>时长（秒）<RollNumber min={.01} value={inspector?.duration??.01} data-roll-duration="" disabled={locked} commit={value=>actions.edit("duration",value)} /></label>
      <label data-roll-slide-label="" hidden={inspector?.hideSlide}>滑音目标<select data-roll-slide="" disabled={locked} value={inspector?.slide??""} onChange={event=>actions.edit("slide",event.currentTarget.value)}>
        <option value="">无滑音</option>{inspector?.pitches.filter(({midi})=>midi!==inspector.selectedMidi).map(({midi,name})=><option key={midi} value={midi}>{name}</option>)}
      </select></label>
    </div>
  </>;
}

export function mountRollView(host:HTMLElement,directTonic:boolean,onTool:(tool:RollTool)=>void,actions:RollActions) {
  const root=createRoot(host);
  const playback=createStore<Playback>(()=>({time:NaN,highlighted:new Set()}));
  const render=(view:RollPresentation,scene?:Scene)=>flushSync(()=>root.render(<RollView {...{actions,onTool,directTonic,scene,view,playback}} />));
  render(initialView);
  return {
    render,
    setPlayhead(time:number){playback.setState({time});},
    highlight(midi:number,on:boolean){
      const highlighted=new Set(playback.getState().highlighted);
      if(on)highlighted.add(midi);else highlighted.delete(midi);
      playback.setState({highlighted});
    },
    destroy(){root.unmount();},
  };
}
