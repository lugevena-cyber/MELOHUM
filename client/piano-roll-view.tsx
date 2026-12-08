import { useState } from 'react';
import { Fragment, memo } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { harmonyAt, harmonyData, inScale, isMidi, key, label, names } from './piano-roll-core';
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
type PitchOptions = { pitches: Array<{ midi: number; name: string }>; selectedMidi: number; drumRows: boolean };

const tools = [['move','移动'],['draw','画音符'],['pan','浏览']] as const;
const spans = [1,2,4,8,16,32,64];

const RollKeyboard = memo(function RollKeyboard({scene}: {scene: Scene}) {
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
        <g className={`roll-audition-key${black?' black':''}${drumRows?' drum':''}`} data-roll-key={midi}>
          <title>{`试听 ${name}${info.chord?' · '+info.chord:''}`}</title>
          <rect className="roll-key-base" x={0} y={yy-12} width={left-1} height={rowHeight-1} />
          <rect className="roll-key-face" x={0} y={yy-12} width={keyWidth} height={rowHeight-1} rx={black?3:0} />
          <text x={keyWidth-6} y={yy+4} textAnchor="end" fontSize={12}>{name}</text>{chord}
        </g> :
        <g data-roll-pitch-label={midi} fill={black?'#d8e9dc':'#13251c'}>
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
  edit(field:HTMLSelectElement | HTMLInputElement):void;
  changeKey():void;
  remove():void;
  undo(forward?:boolean):void;
  fit():void;
  from():void;
  span():void;
  jump(direction:number):void;
};

function RollCanvas({scene,actions}: {scene?: Scene; actions:RollActions}) {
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
    <RollKeyboard scene={scene} />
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
    <path data-roll-cursor="" d={`M${left} 0V${h-22}`} stroke="#ffac87" strokeWidth={2} visibility="hidden" pointerEvents="none" />
  </svg>;
}

function Tonic({change}: {change:()=>void}) {
  return <label>主音<select data-roll-tonic="" onChange={change}>{names.map((name,i)=><option key={i} value={i}>{name}</option>)}</select></label>;
}

function commitOnEnter(event:React.KeyboardEvent<HTMLInputElement>){
  if(event.key==="Enter")event.currentTarget.blur();
}

export type RollTool = typeof tools[number][0];
function RollView({directTonic,scene,options,onTool,actions}: {directTonic:boolean;scene?:Scene;options?:PitchOptions;onTool:(tool:RollTool)=>void;actions:RollActions}) {
  const [tool,setTool]=useState<RollTool>('move');
  const pitches=options?.pitches??[];
  const ticks=scene?(scene.width<440?4:8):0;
  return <>
    <div className="roll-toolbar">
      <strong data-roll-title="" />
      <div className="roll-tools" role="group" aria-label="编辑工具">
        {tools.map(([id,name])=><button key={id} type="button" data-roll-tool={id} aria-pressed={id===tool} onClick={()=>{setTool(id);onTool(id);}}>{name}</button>)}
        <button type="button" data-roll-delete="" onClick={actions.remove}>删除</button>
        <button type="button" data-roll-undo="" onClick={()=>actions.undo()}>撤销</button>
        <button type="button" data-roll-redo="" onClick={()=>actions.undo(true)}>重做</button>
      </div>
      {directTonic&&<Tonic change={actions.changeKey} />}
      <details>
        <summary>音阶与吸附</summary>
        <div className="roll-scale">
          {!directTonic&&<Tonic change={actions.changeKey} />}
          <label>调式<select data-roll-mode="" onChange={actions.changeKey}>
            <option value="major">自然大调</option><option value="minor">自然小调</option>
            <option value="dorian">多利亚</option><option value="chromatic">半音阶（自由音高）</option>
          </select></label>
          <button type="button" data-roll-fit-scale="" onClick={actions.fit}>将本轨音符吸附到音阶</button>
          <label className="inline-check"><input type="checkbox" data-roll-grid="" />1/16 音符吸附</label>
        </div>
      </details>
    </div>
    <div className="roll-window">
      <button type="button" data-roll-prev="" onClick={()=>actions.jump(-1)}>上一段</button><button type="button" data-roll-next="" onClick={()=>actions.jump(1)}>下一段</button>
      <label>起点（秒）<input type="number" min={0} step={.01} defaultValue={0} data-roll-from="" onBlur={actions.from} onKeyDown={commitOnEnter} /></label>
      <label>显示范围<select data-roll-span="" onChange={actions.span} defaultValue={4}>{spans.map(span=><option key={span} value={span}>{span} 秒</option>)}</select></label>
    </div>
    {!directTonic&&<output className="harmony-reference" data-roll-harmony="" />}
    <div className="roll-ruler" aria-hidden="true">
      {scene&&Array.from({length:ticks+1},(_,i)=><span key={i}>{(scene.from+scene.duration*i/ticks).toFixed(2)}s</span>)}
    </div>
    <div className="roll-grid" data-tool={tool} tabIndex={0} aria-label="音高滚动区域"><RollCanvas scene={scene} actions={actions} /></div>
    <output className="roll-status" aria-live="polite" />
    <div className="roll-inspector" hidden>
      <label>音高<select data-roll-pitch="" onChange={event=>actions.edit(event.currentTarget)}>{pitches.map(({midi,name})=><option key={midi} value={midi}>{name}</option>)}</select></label>
      <label>起点（秒）<input type="number" min={0} step={.01} data-roll-start="" onBlur={event=>actions.edit(event.currentTarget)} onKeyDown={commitOnEnter} /></label>
      <label>时长（秒）<input type="number" min={.01} step={.01} data-roll-duration="" onBlur={event=>actions.edit(event.currentTarget)} onKeyDown={commitOnEnter} /></label>
      <label data-roll-slide-label="">滑音目标<select data-roll-slide="" onChange={event=>actions.edit(event.currentTarget)}>
        <option value="">无滑音</option>{!options?.drumRows&&pitches.filter(({midi})=>midi!==options?.selectedMidi)
          .map(({midi,name})=><option key={midi} value={midi}>{name}</option>)}
      </select></label>
    </div>
  </>;
}

export function mountRollView(host: HTMLElement,directTonic: boolean,onTool:(tool:RollTool)=>void,actions:RollActions) {
  const root=createRoot(host);
  let options: PitchOptions | undefined;
  flushSync(()=>root.render(<RollView actions={actions} onTool={onTool} directTonic={directTonic} />));
  return {
    render(scene: Scene, nextOptions?: PitchOptions) {
      if(nextOptions)options=nextOptions;
      flushSync(()=>root.render(<RollView actions={actions} onTool={onTool} directTonic={directTonic} scene={scene} options={options} />));
    },
    destroy(){root.unmount();},
  };
}
