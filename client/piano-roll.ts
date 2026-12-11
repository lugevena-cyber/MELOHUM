import { mountRollView,spans } from './piano-roll-view';
import {clamp,key,inScale,snapPitch,label,moveNote,isMidi,harmonyData} from './piano-roll-core';
import {copyRollNotes, createPianoRollHistory, replaceRollNotes} from './piano-roll-history';
import type {RollField} from './piano-roll-view';
import type {KeyInput, NoteGeometry, PianoRollNote} from './piano-roll-core';

type Range = { from: number; duration: number };
type Point = { x: number; y: number };
type Geometry = NoteGeometry & {
 w: number; h: number; left: number; top: number;
 x: (time: number) => number; y: (midi: number) => number;
};
type Tool = 'move' | 'draw' | 'pan';
type NoteDrag = {
 index: number; ref: PianoRollNote[]; original: PianoRollNote; before: PianoRollNote[];
 pointer: number; start: Point; range: Range; geometry: Geometry;
 pitchMoved: boolean; resize: boolean; moved: boolean;
};
export type PianoRollOptions = {
 owner: string;
 title?: string;
 getNotes: () => PianoRollNote[];
 getKey?: () => KeyInput | null | undefined;
 setKey?: (value: ReturnType<typeof key>) => void;
 getBpm?: () => number;
 getWindow?: () => Range;
 filter?: (note: PianoRollNote) => boolean;
 locked?: () => boolean;
 maxTime?: number;
 defaultMidi?: number;
 disableSlide?: boolean;
 lanes?: readonly number[] | null;
 laneNames?: Readonly<Record<number, string>> | null;
 directTonic?: boolean;
 auditionPitch?: (midi: number) => void;
 onBegin?: () => void;
 onChange?: () => void;
};

const drumCategories: Readonly<Record<number, string | undefined>> = {36:'kick',38:'snare',42:'hat'};

let rollCount=0;
export function mount(host: HTMLElement,initial: PianoRollOptions){
 let opts=initial, owner=opts.owner, model=opts.getNotes(), selected=-1;
 let drag: NoteDrag | null = null;
 const history = createPianoRollHistory();
 let windowStart=model.length?Math.max(0,Math.floor(Math.min(...model.map(n=>n.start)))):0, windowLength=4;
 let geometry: Geometry;
 let viewportWindow: string | null = null;
 let tool: Tool = 'move';
 let gridEnabled=false;
 let playhead=NaN;
 const directTonic=Boolean(opts.directTonic);
 host.classList.add('editable-piano-roll');
 const view=mountRollView(host,directTonic,next=>{tool=next;render();},{
  pointerDown,pointerMove,pointerEnd,doubleClick,keyDown,
  edit:editInspector,changeKey,remove,undo,fit:fitScale,from:changeWindowStart,
  span:changeWindowSpan,jump:jumpWindow,grid:checked=>{gridEnabled=checked;render();},
 });
 function find<T extends Element = HTMLElement>(selector: string) {
  const result = host.querySelector<T>(selector);
  if (!result) throw new Error('Missing piano-roll control: ' + selector);
  return result;
 }
 const svg=find<SVGSVGElement>('svg'),scroller=find('.roll-grid'),ruler=find('.roll-ruler');
 const allPitches=Array.from({length:128},(_,i)=>127-i);
 const clipId='roll-grid-'+(++rollCount);
 const snapshot=()=>copyRollNotes(model);
 function locked(){return Boolean(opts.locked?.());}
 function changed(before: PianoRollNote[]){if(history.record(before,model))opts.onChange?.();}
 function windowRange(){return opts.getWindow?.()||{from:windowStart,duration:windowLength};}
 function render(message?:string){
  if(!drag&&model!==opts.getNotes()){model=opts.getNotes();history.clear();selected=-1;}
  const r=drag?.range||windowRange(),scale=key(opts.getKey?.()),lanes=opts.lanes,shown=model.map((n,i)=>({n,i})).filter(({n})=>n.start<r.from+r.duration&&n.start+n.duration>r.from&&(!opts.filter||opts.filter(n)));
  const widthPx=Math.max(220,scroller.clientWidth||340),rowHeight=opts.lanes?44:24;
  const rows=lanes?[...lanes].sort((a,b)=>b-a):allPitches;
  const harmony=lanes?null:harmonyData(scale);
  const low=rows[rows.length-1],high=rows[0],top=14,left=lanes?86:harmony?118:opts.auditionPitch?74:45,h=rows.length*rowHeight+36,w=widthPx,width=w-left-12;
  const height=(rows.length-1)*rowHeight,x=(t: number)=>left+(t-r.from)/r.duration*width,y=(n: number)=>top+(lanes?rows.indexOf(n):high-n)*rowHeight;
  geometry={low,high,width,height,duration:r.duration,w,h,left,top,x,y};
  const note=model[selected];
  const status=message??(note?(opts.laneNames?.[note.midi]||label(note.midi))+" · "+note.start.toFixed(3)+" 秒 · 时长 "+note.duration.toFixed(3)+" 秒":
    shown.length+" 个可见音符 · 拖动音符移动，选中后拖右端改时长。浏览模式可滑动音高网格。");
  view.render({title:opts.title||"音符编辑",tool,locked:locked(),grid:gridEnabled,status,
   canUndo:history.canUndo,canRedo:history.canRedo,canFit:Boolean(model.length)&&scale.mode!=="chromatic",
   windowStart,windowLength,externalWindow:Boolean(opts.getWindow),right:ruler.clientWidth-w+12,
   inspector:note?{pitches:rows.map(midi=>({midi,name:opts.laneNames?.[midi]||label(midi)})),
     selectedMidi:note.midi,start:Number(note.start.toFixed(3)),duration:Number(note.duration.toFixed(3)),
     slide:note.slideMidi===note.midi?"":String(note.slideMidi??""),hideSlide:Boolean(lanes||opts.disableSlide)}:undefined,
  },{clipId,from:r.from,duration:r.duration,rows,rowHeight,drumRows:Boolean(lanes),
   audition:Boolean(opts.auditionPitch),scale,laneNames:opts.laneNames,left,width,w,h,x,y,notes:shown,selected});
  view.setPlayhead(playhead);
  const signature=owner+':'+r.from+':'+r.duration;
  if(!drag&&signature!==viewportWindow&&scroller.clientHeight){
   viewportWindow=signature;
   const pitches=shown.map(({n})=>n.midi).sort((a,b)=>a-b),center=model[selected]?.midi??pitches[Math.floor(pitches.length/2)]??60;
   scroller.scrollTop=lanes?0:Math.max(0,y(center)-scroller.clientHeight/2);
  }
 }
 function point(event: MouseEvent){const rect=svg.getBoundingClientRect();return {x:(event.clientX-rect.left)/rect.width*geometry.w,y:(event.clientY-rect.top)/rect.height*geometry.h};}
 function finish(cancel=false){if(!drag)return;const d=drag;drag=null;try{if(svg.hasPointerCapture(d.pointer))svg.releasePointerCapture(d.pointer);}catch{}if(cancel)replaceRollNotes(d.ref,d.before);else changed(d.before);render();}
 function pointerDown(e:PointerEvent){
  if(e.button!==0||locked()||drag)return;
  if (!(e.target instanceof Element)) return;
  const pianoKey=e.target.closest<SVGElement>('[data-roll-key]');
  if(pianoKey){opts.auditionPitch?.(Number(pianoKey.dataset.rollKey));return;}
  const target=e.target.closest<SVGElement>('[data-roll-index]');
  if(tool==='pan')return;
  if(!target){if(tool==='draw'&&point(e).x>=geometry.left)add(e);return;}
  const index=Number(target.dataset.rollIndex);selected=index;opts.onBegin?.();const p=point(e);drag={index,ref:model,original:{...model[index]},before:snapshot(),pointer:e.pointerId,start:p,range:{...windowRange()},geometry:{...geometry},pitchMoved:false,resize:Boolean(e.target.closest('[data-roll-resize]')),moved:false};svg.setPointerCapture(e.pointerId);svg.focus({preventScroll:true});e.preventDefault();render();
 }
 function pointerMove(e:PointerEvent){if(!drag||e.pointerId!==drag.pointer)return;if(locked()){finish(true);return;}const p=point(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y;if(!drag.moved&&Math.hypot(dx,dy)<4)return;drag.moved=true;drag.pitchMoved ||= Math.abs(dy)>.01;const next=moveNote(drag.original,dx,opts.lanes?0:dy,drag.geometry,opts.getKey?.(),{resize:drag.resize,maxTime:opts.maxTime||7200,grid:gridEnabled?60/(opts.getBpm?.()||84)/4:0,lanes:opts.lanes,pitchMoved:drag.pitchMoved});if(opts.lanes&&!drag.resize){const ordered=[...opts.lanes].sort((a,b)=>b-a);next.midi=ordered[clamp(ordered.indexOf(drag.original.midi)+Math.round(dy/44),0,ordered.length-1)];if(next.midi!==drag.original.midi)next.manualEdited=true;}Object.assign(model[drag.index],next);render(`落音 ${opts.lanes?(opts.laneNames?.[next.midi]||label(next.midi)):label(next.midi)} · ${next.start.toFixed(3)} 秒`);}
 function pointerEnd(e:PointerEvent,cancel:boolean){if(drag&&drag.pointer===e.pointerId)finish(cancel);}
 const blur=()=>finish(true);window.addEventListener('blur',blur);
 function add(event?: MouseEvent){if(locked())return;opts.onBegin?.();const before=snapshot(),r=windowRange(),p=event?point(event):null,start=p?r.from+(p.x-geometry.left)/geometry.width*r.duration:r.from,midi=p?(opts.lanes?[...opts.lanes].sort((a,b)=>b-a)[clamp(Math.round((p.y-geometry.top)/44),0,opts.lanes.length-1)]:geometry.high-(p.y-geometry.top)/24):(opts.defaultMidi??60);const n: PianoRollNote={midi:opts.lanes?opts.lanes.reduce((b,v)=>Math.abs(v-midi)<Math.abs(b-midi)?v:b):snapPitch(midi,opts.getKey?.()),start:clamp(start,0,opts.maxTime||7200),duration:Math.min(.5,60/(opts.getBpm?.()||84)),confidence:1,manualEdited:true};if(gridEnabled){const step=60/(opts.getBpm?.()||84)/4;n.start=Math.round(n.start/step)*step;}if(opts.lanes){n.category=drumCategories[n.midi];n.name=opts.laneNames?.[n.midi]||label(n.midi);}n.start=Math.min(n.start,Math.max(0,(opts.maxTime||7200)-n.duration));model.push(n);selected=model.length-1;changed(before);render();}
 function doubleClick(e:MouseEvent){if(tool==='move'&&point(e).x>=geometry.left&&e.target instanceof Element&&!e.target.closest('[data-roll-index]'))add(e);}
 function editInspector(field:RollField,value:string){
  const note=model[selected];if(locked()||!note)return;
  const before=snapshot(),limit=opts.maxTime||7200;
  opts.onBegin?.();
  if(field==="pitch"){note.originalMidi??=note.midi;note.midi=Number(value);}
  if(field==="slide"){if(value==='')delete note.slideMidi;else note.slideMidi=Number(value);}
  if(field==="start"&&value!=='')note.start=clamp(Number(value),0,limit-note.duration);
  if(field==="duration"&&value!=='')note.duration=clamp(Number(value),.01,Math.max(.01,limit-note.start));
  note.manualEdited=true;changed(before);render();
 }
 function remove(){if(locked()||selected<0)return;opts.onBegin?.();const before=snapshot();model.splice(selected,1);selected=Math.min(selected,model.length-1);changed(before);render();}
 function undo(forward=false){if(locked()||drag)return;const before=history.step(forward,model);if(!before)return;opts.onBegin?.();replaceRollNotes(model,before);selected=Math.min(selected,model.length-1);opts.onChange?.();render();}
 function changeKey(tonic:string,mode:string){if(locked())return;opts.setKey?.(key({tonic,mode}));render();}
 function fitScale(){
  if(locked()||opts.lanes)return;
  const before=snapshot(),scale=opts.getKey?.();
  let count=0;
  for(const note of model){
   const midi=snapPitch(note.midi,scale),slide=isMidi(note.slideMidi)?snapPitch(note.slideMidi,scale):note.slideMidi;
   if(midi===note.midi&&slide===note.slideMidi)continue;
   note.originalMidi??=note.midi;
   note.midi=midi;
   if(isMidi(slide))note.slideMidi=slide;
   note.manualEdited=true;
   count++;
  }
  if(count){opts.onBegin?.();changed(before);}
  render(count?`已调整 ${count} 个音符，可撤销。`:'本轨音符已在所选音阶中。');
 }
 function changeWindowStart(value:string){windowStart=clamp(Number(value)||0,0,7200);render();}
 function changeWindowSpan(value:string){
  const span=Number(value),note=model[selected];
  if(note&&note.start<windowStart+windowLength&&note.start+note.duration>windowStart)windowStart=Math.max(0,note.start-span*.25);
  windowLength=span;
  render();
 }
 function jumpWindow(direction:number){
  windowStart=clamp(windowStart+direction*windowLength,0,7200-windowLength);
  render();
 }
 function keyDown(e:KeyboardEvent){if(locked())return;if(e.key==='Escape'){finish(true);return;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey);return;}if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove();return;}if(selected<0||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const before=snapshot(),n=model[selected];opts.onBegin?.();if(e.key==='ArrowLeft'||e.key==='ArrowRight')n.start=clamp(n.start+(e.key==='ArrowRight'?1:-1)*.01,0,Math.max(0,(opts.maxTime||7200)-n.duration));else{const d=e.key==='ArrowUp'?1:-1;if(opts.lanes){const sorted=[...opts.lanes].sort((a,b)=>a-b);n.midi=sorted[clamp(sorted.indexOf(n.midi)+d,0,sorted.length-1)];}else{let next=n.midi+d;while(next>0&&next<127&&!inScale(next,opts.getKey?.()))next+=d;n.midi=snapPitch(next,opts.getKey?.(),d);}}n.manualEdited=true;changed(before);render();}
 function setPlayhead(time:number){playhead=time;view.setPlayhead(time);}
 const resize=new ResizeObserver(()=>{if(!drag&&scroller.clientWidth&&geometry?.w!==Math.max(220,scroller.clientWidth))render();});
 resize.observe(scroller);
 function highlightMidi(midi: number,on: boolean){
  view.highlight(midi,on);
  const top=geometry.y(midi);
  if(on&&(top<scroller.scrollTop+12||top>scroller.scrollTop+scroller.clientHeight-12))scroller.scrollTop=Math.max(0,top-scroller.clientHeight/2);
 }
 render();return {render,update(next: PianoRollOptions){if(drag)finish(true);if(next.owner!==owner||next.getNotes()!==model){owner=next.owner;model=next.getNotes();selected=-1;history.clear();windowStart=model.length?Math.max(0,Math.floor(Math.min(...model.map(n=>n.start)))):0;viewportWindow=null;}opts=next;render();},setPlayhead,highlightMidi,visibleStart:()=>windowRange().from,focusNotes(){viewportWindow=null;render();},editFrom(start: number,duration: number){
  windowStart=start;
  windowLength=spans.find(span=>span>=duration)||64;
  tool="draw";
  render();
 },destroy(){finish(true);resize.disconnect();window.removeEventListener('blur',blur);view.destroy();}};

}
