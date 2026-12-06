import { dragDelta } from './arrangement-edit';
import { move, trim, regions } from './timeline-regions';

type Region=ReturnType<typeof regions>[number];
type Content=Parameters<typeof move>[0];
type Track={id:string};
type Options={
 headers:HTMLElement;lanes:HTMLElement;status:HTMLElement;snap:HTMLInputElement;
 context:()=>{tracks:Track[];duration:number;baseBpm:number;bpm:number;playing:boolean;position:number;scissors:boolean};
 locked:()=>boolean;onLocked:()=>void;regions:(track:Track)=>Region[];
 selectClip:(clip:HTMLElement)=>void;selectTrack:(id:string,restart:boolean)=>void;
 snapshot:(track:Track)=>Content;nextId:()=>string;stop:()=>void;resume:(time:number)=>void;
 commit:(track:Track,before:Content,after:Content)=>void;reorder:(id:string,index:number)=>void;refresh:()=>void;
};
type Held={id:number;target:HTMLElement;track:Track;x:number;y:number;moved:boolean};
type Order=Held&{kind:'order';index:number;rows:{el:HTMLElement;y:number;index:number}[]};
type Shift=Held&{kind:'shift';clip:HTMLElement;region:Region;edge?:'start'|'end';before:Content;delta:number;
 width:number;duration:number;resume:boolean;position:number;scale:number};
export function mountTrackDrag(o:Options) {
 let drag:Order|Shift|undefined;
 let suppressed=false;
 function start(e:PointerEvent) {
  if(e.button!==0||drag||!(e.target instanceof Element))return;
  const source=e.target,order=source.closest<HTMLElement>('[data-track-drag]'),clip=source.closest<HTMLElement>('[data-track-shift]');
  const context=o.context();
  if(!order&&(!clip||context.scissors))return;
  const grip=source.closest('.track-shift-grip'),side=source.closest<HTMLElement>('[data-region-edge]')?.dataset.regionEdge;
  const edge=side==='start'||side==='end'?side:undefined;
  if(!order&&((e.pointerType==='touch'&&!edge&&!grip)||(source.closest('button,input,select')&&!grip)))return;
  if(o.locked()){o.onLocked();return;}
  const track=context.tracks.find(t=>t.id===(order?.dataset.trackDrag??clip?.dataset.trackShift));
  if(!track)return;
  const target=order?o.headers:o.lanes;
  const held={id:e.pointerId,target,track,x:e.clientX,y:e.clientY,moved:false};
  if(order){
   const rows=Array.from(o.headers.querySelectorAll<HTMLElement>('[data-track-id]'),el=>{
    const box=el.getBoundingClientRect();
    return {el,y:box.top+box.height/2,index:context.tracks.findIndex(t=>t.id===el.dataset.trackId)};
   }).filter(row=>row.index>=0);
   drag={...held,kind:'order',index:context.tracks.indexOf(track),rows};
  }else if(clip){
   const region=o.regions(track)[Number(clip.dataset.timelineRegion)];
   if(!region)return;
   drag={...held,kind:'shift',clip,region,edge,before:o.snapshot(track),delta:0,
    width:Math.max(1,clip.closest('.arrange-lane')?.getBoundingClientRect().width||1),duration:context.duration,
    resume:context.playing,position:context.position,scale:context.baseBpm/context.bpm};
   o.selectClip(clip);
  }
  if(!drag)return;
  o.selectTrack(track.id,Boolean(order));
  e.preventDefault();e.stopPropagation();
  if(drag.kind==='shift')o.stop();
  target.setPointerCapture(e.pointerId);
  target.classList.add('layout-dragging');
 }
 function update(e:PointerEvent) {
  if(!drag||drag.id!==e.pointerId)return;
  e.preventDefault();
  if(drag.kind==='order'){
   if(Math.abs(e.clientY-drag.y)<4||!drag.rows.length)return;
   drag.moved=true;
   const row=drag.rows.reduce((a,b)=>Math.abs(a.y-e.clientY)<=Math.abs(b.y-e.clientY)?a:b);
   drag.index=row.index;
   drag.rows.forEach(item=>item.el.classList.toggle('track-drop-target',item===row));
   o.status.textContent='放到第 '+(drag.index+1)+' 轨';
   return;
  }
  const dx=e.clientX-drag.x;
  if(Math.abs(dx)<3&&!drag.moved)return;
  drag.moved=true;
  const bpm=o.context().baseBpm,step=60/bpm/4,raw=dx/drag.width*drag.duration;
  const delta=o.snap.checked&&!e.altKey?Math.round(raw/step)*step:raw;
  const {start,end}=drag.region;
  drag.delta=dragDelta(start,end,delta,drag.edge);
  if(drag.edge){
   const crop=Math.abs(drag.delta)/(end-start)*100;
   drag.clip.style.clipPath=drag.edge==='start'?'inset(0 0 0 '+crop+'%)':'inset(0 '+crop+'% 0 0)';
  }else drag.clip.style.transform='translateX('+(drag.delta/drag.duration*drag.width)+'px)';
  o.status.textContent=(drag.edge?'片段裁剪':'片段移动')+' · '+(delta>=0?'+':'')+(delta*bpm/60).toFixed(2)+' 拍';
 }
 function finish(e:PointerEvent|null,cancelled:boolean) {
  if(!drag||(e&&drag.id!==e.pointerId))return;
  const d=drag;drag=undefined;
  d.target.classList.remove('layout-dragging');
  if(d.target.hasPointerCapture(d.id))d.target.releasePointerCapture(d.id);
  const valid=!o.locked()&&o.context().tracks.includes(d.track);
  if(d.kind==='order'){
   d.rows.forEach(row=>row.el.classList.remove('track-drop-target'));
   if(valid&&!cancelled&&d.moved)o.reorder(d.track.id,d.index);
  }else{
   d.clip.style.transform='';d.clip.style.clipPath='';
   if(valid&&!cancelled&&d.moved&&d.delta){
    const id=o.nextId();
    const next=d.edge?trim(d.before,d.region,d.edge,d.delta,d.scale,id):move(d.before,d.region,d.delta,id);
    o.commit(d.track,d.before,next);
   }
   if(valid&&d.resume)o.resume(d.position);
  }
  suppressed=true;
  window.setTimeout(()=>{suppressed=false;},0);
  o.refresh();
 }
 for(const el of [o.headers,o.lanes]){
  el.addEventListener('pointerdown',start);el.addEventListener('pointermove',update);
  for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
   el.addEventListener(event,e=>finish(e,event!=='pointerup'));
  el.addEventListener('click',e=>{if(suppressed){e.preventDefault();e.stopImmediatePropagation();}},true);
 }
 window.addEventListener('blur',()=>finish(null,true));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag){e.preventDefault();finish(null,true);}});
 return {get active(){return Boolean(drag);},get suppressClick(){return suppressed;}};
}

