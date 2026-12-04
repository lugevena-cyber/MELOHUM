const trackEditing={drag:null,history:[],redo:[],suppressClick:false,projectId:undefined};
let arrangementTrackSelection=null;

function selectedArrangementTrack(){
 return arrangement.tracks.find(track=>track.id===arrangementTrackSelection);
}

function syncArrangementTrackSelection(){
 syncAiTrackSelection();
 const id=selectedArrangementTrack()?.id;
 for(const container of [els.arrangementTrackHeaders,els.arrangementLanes]){
  for(const row of container.querySelectorAll('[data-track-id]')){
   const selected=row.dataset.trackId===id;
   row.classList.toggle('selected',selected);
   row.querySelector('[data-select-track]')?.setAttribute('aria-pressed',String(selected));
  }
 }
}

function selectArrangementTrack(id,{restartLoop=true}={}){
 if(id!==null&&!arrangement.tracks.some(track=>track.id===id))return;
 if(arrangementTrackSelection===id)return;
 arrangementTrackSelection=id;
 syncArrangementTrackSelection();
 renderPerformanceKeyboard();
 renderTrackChannelStrip();
 window.MeldArrangementRoll?.render();
 renderArrangementSectionControls();
 if(restartLoop && sectionLoopEnabled && !layoutLocked() && (arrangement.isPlaying||arrangement.loadingAudio)){
  playArrangement(arrangement.playhead);
 }
}
function trackContentStart(track){const times=[...(track.notes||[]).map(n=>n.start),...(track.audioClips||[]).map(c=>c.start)];return times.length?Math.min(...times):0;}
function trackContentSnapshot(track){return {notes:(track.notes||[]).map(n=>({...n})),audioClips:(track.audioClips||[]).map(c=>({...c,peaks:[...(c.peaks||[])]})),midiDrafts:(track.midiDrafts||[]).map(draft=>({...draft}))};}
function layoutLocked(){return Boolean(performanceInput.recording||performanceInput.preparing);}
function recordTrackLayout(action){if(trackEditing.projectId!==state.activeProjectId){trackEditing.history=[];trackEditing.redo=[];trackEditing.projectId=state.activeProjectId;}trackEditing.history.push(action);if(trackEditing.history.length>80)trackEditing.history.shift();trackEditing.redo=[];}
function reorderArrangementTrack(id,index,record=true){
 if(layoutLocked())return false;const from=arrangement.tracks.findIndex(t=>t.id===id);if(from<0)return false;
 const to=Math.max(0,Math.min(arrangement.tracks.length-1,Math.round(index)));if(to===from)return false;
 const before=arrangement.tracks.map(t=>t.id),[track]=arrangement.tracks.splice(from,1);arrangement.tracks.splice(to,0,track);
 if(record)recordTrackLayout({kind:'order',before,after:arrangement.tracks.map(t=>t.id)});persistArrangement();renderArrangement();return true;
}
function shiftedTrackContent(original,delta){
 const starts=[...original.notes,...original.audioClips,...original.midiDrafts].map(item=>item.start);
 const minimum=starts.length?Math.min(...starts):0;
 delta=Math.max(-minimum,Math.min(7200,delta));
 const shift=item=>({...item,start:delta===0?item.start:Math.round((item.start+delta)*10000)/10000});
 return {notes:original.notes.map(shift),audioClips:original.audioClips.map(shift),midiDrafts:original.midiDrafts.map(shift)};
}
function commitTrackShift(track,before,record=true){const after=trackContentSnapshot(track);if(JSON.stringify(before)===JSON.stringify(after))return false;if(record)recordTrackLayout({kind:'shift',trackId:track.id,before,after});calculateArrangementDuration();persistArrangement();renderArrangement();return true;}
function timelineRegions(track){
 return MeldTimelineRegions.regions(track.notes,track.audioClips||[],240/arrangement.baseBpm,arrangement.baseBpm/arrangement.bpm,track.midiDrafts);
}
function moveTrackContentTo(id,start){
 if(layoutLocked()||!Number.isFinite(start))return false;const track=arrangement.tracks.find(t=>t.id===id);if(!track||!MeldMaterialCore.hasContent(track))return false;
 const resume=arrangement.isPlaying||arrangement.loadingAudio,position=arrangement.playhead;stopArrangementPlayback(false);const before=trackContentSnapshot(track);Object.assign(track,shiftedTrackContent(before,Math.max(0,start)-trackContentStart(track)));const changed=commitTrackShift(track,before);if(resume)playArrangement(position);return changed;
}
function deleteArrangementTracks(ids){
 if(layoutLocked()||trackEditing.drag)return 0;
 const before=arrangement.tracks.map(track=>track.id);
 const removed=arrangement.tracks.filter(track=>ids.has(track.id)).map(cloneArrangementTrackData);
 if(!removed.length)return 0;
 releasePerformanceKeys();
 stopArrangementPlayback(false);
 arrangement.tracks=arrangement.tracks.filter(track=>!ids.has(track.id));
 recordTrackLayout({kind:'delete',before,removed});
 if(ids.has(arrangementTrackSelection))arrangementTrackSelection=null;
 calculateArrangementDuration();persistArrangement();renderArrangement();
 return removed.length;
}
function undoTrackLayout(redo=false){
 if(layoutLocked()||trackEditing.drag)return;const from=redo?trackEditing.redo:trackEditing.history,to=redo?trackEditing.history:trackEditing.redo,action=from.at(-1);if(!action)return;
 if(action.kind==='shift'){const track=arrangement.tracks.find(t=>t.id===action.trackId),expected=redo?action.before:action.after;if(!track||JSON.stringify(trackContentSnapshot(track))!==JSON.stringify(expected)){showToast('音轨内容已有后续修改，不能撤销这次移动');return;}stopArrangementPlayback(false);Object.assign(track,JSON.parse(JSON.stringify(redo?action.after:action.before)));}
 else if(action.kind==='rename'){
  const track=arrangement.tracks.find(item=>item.id===action.trackId);
  if(!track||track.name!==(redo?action.before:action.after)){showToast('音轨名称已变化');return;}
  track.name=redo?action.after:action.before;
 }
 else if(action.kind==='delete'){
  releasePerformanceKeys();stopArrangementPlayback(false);
  const ids=new Set(action.removed.map(track=>track.id));
  if(redo){
   if(action.removed.some(saved=>JSON.stringify(arrangement.tracks.find(track=>track.id===saved.id))!==JSON.stringify(saved))){showToast('恢复的音轨已有修改，不能重做删除');return;}
   arrangement.tracks=arrangement.tracks.filter(track=>!ids.has(track.id));
   if(ids.has(arrangementTrackSelection))arrangementTrackSelection=null;
  }else{
   const tracks=new Map([...action.removed.map(cloneArrangementTrackData),...arrangement.tracks].map(track=>[track.id,track]));
   arrangement.tracks=[...action.before.filter(id=>tracks.has(id)).map(id=>tracks.get(id)),...arrangement.tracks.filter(track=>!action.before.includes(track.id))];
  }
 }
 else{
  const expected=redo?action.before:action.after;
  if(arrangement.tracks.length!==expected.length||arrangement.tracks.some((track,index)=>track.id!==expected[index])){
   showToast('音轨已有后续修改，不能恢复这次排序');
   return;
  }
  const order=redo?action.after:action.before;
  const byId=new Map(arrangement.tracks.map(track=>[track.id,track]));
  arrangement.tracks=order.map(id=>byId.get(id));
 }
 from.pop();to.push(action);calculateArrangementDuration();persistArrangement();renderArrangement();
}
let timelineScissors=false;
let selectedTimelineClip=null;

function setTimelineScissors(enabled){
 timelineScissors=enabled;
 document.getElementById('timelineScissors').setAttribute('aria-pressed',String(enabled));
 els.arrangementLanes.classList.toggle('timeline-scissors',enabled);
 if(enabled)setAiTrackSelectionTool(false);
}
function selectTimelineClip(clip){
 selectedTimelineClip=clip;
 els.arrangementLanes.querySelector('.timeline-region-selected')?.classList.remove('timeline-region-selected');
 clip?.classList.add('timeline-region-selected');
 document.getElementById('timelineDeleteRegion').disabled=!clip;
}
function timelineClipTarget(clip){
 if(!clip?.isConnected)return {};
 const track=arrangement.tracks.find(item=>item.id===clip.dataset.trackShift);
 return {track,region:track&&timelineRegions(track)[Number(clip.dataset.timelineRegion)]};
}
function deleteTimelineClip(){
 if(layoutLocked()||trackEditing.drag)return;
 const {track,region}=timelineClipTarget(selectedTimelineClip);
 if(!region)return;
 const before=trackContentSnapshot(track);
 stopArrangementPlayback(false);
 Object.assign(track,MeldTimelineRegions.remove(before,region));
 selectTimelineClip(null);
 commitTrackShift(track,before);
}
function splitTimelineClip(clip,clientX){
 const {track,region}=timelineClipTarget(clip);
 if(!region||layoutLocked())return;
 const rect=clip.getBoundingClientRect();
 const at=clientX===undefined?arrangement.playhead:region.start+(clientX-rect.left)/rect.width*(region.end-region.start);
 const before=trackContentSnapshot(track);
 const next=MeldTimelineRegions.split(before,region,at,arrangement.baseBpm/arrangement.bpm,makeId('region'),makeId('region'));
 if(!next){showToast('请点击片段内部可分割的位置');return;}
 stopArrangementPlayback(false);
 selectTimelineClip(null);
 Object.assign(track,next);
 commitTrackShift(track,before);
}
function beginTrackLayoutDrag(event){
 if(event.button!==0||trackEditing.drag)return;
 const edge=event.target.closest('[data-region-edge]')?.dataset.regionEdge;
 const order=event.target.closest('[data-track-drag]'),clip=event.target.closest('[data-track-shift]');if(!order&&(!clip||timelineScissors))return;
 if(event.pointerType==='touch'&&!order&&!edge&&!event.target.closest('.track-shift-grip'))return;
 if(!order&&event.target.closest('button,input,select')&&!event.target.closest('.track-shift-grip'))return;
 if(layoutLocked()){showToast('请先停止分轨录制，再移动音轨');return;}
 const id=order?order.dataset.trackDrag:clip.dataset.trackShift,track=arrangement.tracks.find(t=>t.id===id);if(!track)return;
 const regions=order?[]:timelineRegions(track);
 const region=order?null:regions[Number(clip.dataset.timelineRegion)];
 if(!order&&!region)return;
 if(!order)selectTimelineClip(clip);
 selectArrangementTrack(id,{restartLoop:Boolean(order)});
 event.preventDefault();event.stopPropagation();const target=order?els.arrangementTrackHeaders:els.arrangementLanes;
 const headers=[...els.arrangementTrackHeaders.querySelectorAll('[data-track-id]')],lane=clip?.closest('.arrange-lane');
 trackEditing.drag={kind:order?'order':'shift',pointerId:event.pointerId,target,id,track,region,clip,edge,delta:0,regionId:order?null:makeId('region'),
  startX:event.clientX,startY:event.clientY,before:trackContentSnapshot(track),duration:arrangement.duration,
  width:Math.max(1,lane?.getBoundingClientRect().width||1),headers:headers.map(h=>({id:h.dataset.trackId,center:h.getBoundingClientRect().top+h.getBoundingClientRect().height/2,element:h})),index:arrangement.tracks.indexOf(track),resume:!order&&(arrangement.isPlaying||arrangement.loadingAudio),position:arrangement.playhead,moved:false,lane};
 if(!order){releasePerformanceKeys();stopArrangementPlayback(false);}target.setPointerCapture(event.pointerId);target.classList.add('layout-dragging');
}
function moveTrackLayoutDrag(event){
 const drag=trackEditing.drag;if(!drag||event.pointerId!==drag.pointerId)return;event.preventDefault();
 if(drag.kind==='order'){if(Math.abs(event.clientY-drag.startY)<4)return;drag.moved=true;let index=0;for(let i=1;i<drag.headers.length;i++)if(Math.abs(event.clientY-drag.headers[i].center)<Math.abs(event.clientY-drag.headers[index].center))index=i;drag.index=index;drag.headers.forEach((h,i)=>h.element.classList.toggle('track-drop-target',i===index));document.getElementById('trackLayoutStatus').textContent=`放到第 ${index+1} 轨`;}
 else{
  const dx=event.clientX-drag.startX;if(Math.abs(dx)<3&&!drag.moved)return;
  drag.moved=true;
  const raw=dx/drag.width*drag.duration,snap=document.getElementById('arrangementMoveSnap').checked&&!event.altKey;
  const step=60/arrangement.baseBpm/4,delta=snap?Math.round(raw/step)*step:raw;
  const {start,end}=drag.region;
  const minSpan=Math.min(.03,end-start);
  drag.delta=drag.edge==='start'?Math.max(0,Math.min(end-start-minSpan,delta)):
   drag.edge==='end'?Math.min(0,Math.max(start+minSpan-end,delta)):
   Math.max(-start,Math.min(7200-end,delta));
  if(drag.edge){
   const crop=Math.abs(drag.delta)/(end-start)*100;
   drag.clip.style.clipPath=drag.edge==='start'?`inset(0 0 0 ${crop}%)`:`inset(0 ${crop}% 0 0)`;
  }else{
   drag.clip.style.transform=`translateX(${drag.delta/drag.duration*drag.width}px)`;
  }
  document.getElementById('trackLayoutStatus').textContent=`${drag.edge?'片段裁剪':'片段移动'} · ${delta>=0?'+':''}${(delta*arrangement.baseBpm/60).toFixed(2)} 拍`;
 }
}
function endTrackLayoutDrag(event,cancel=false){
 const drag=trackEditing.drag;if(!drag||(event&&event.pointerId!==drag.pointerId))return;trackEditing.drag=null;drag.target.classList.remove('layout-dragging');drag.headers.forEach(h=>h.element.classList.remove('track-drop-target'));if(drag.target.hasPointerCapture(drag.pointerId))drag.target.releasePointerCapture(drag.pointerId);
 if(drag.kind==='shift'){
  drag.clip.style.transform='';
  drag.clip.style.clipPath='';
  if(!cancel&&drag.moved&&drag.delta){
   const next=drag.edge?
    MeldTimelineRegions.trim(drag.before,drag.region,drag.edge,drag.delta,arrangement.baseBpm/arrangement.bpm,drag.regionId):
    MeldTimelineRegions.move(drag.before,drag.region,drag.delta,drag.regionId);
   Object.assign(drag.track,next);
   commitTrackShift(drag.track,drag.before);
  }
  if(drag.resume)playArrangement(drag.position);
 }
 else if(!cancel&&drag.moved)reorderArrangementTrack(drag.id,drag.index);
 trackEditing.suppressClick=true;window.setTimeout(()=>{trackEditing.suppressClick=false;},0);renderTrackLayoutState();
}
function renderTrackLayoutState(){if(selectedTimelineClip&&!selectedTimelineClip.isConnected)selectTimelineClip(null);if(trackEditing.projectId!==state.activeProjectId){trackEditing.history=[];trackEditing.redo=[];trackEditing.projectId=state.activeProjectId;}const undo=document.getElementById('trackLayoutUndo');if(!undo)return;undo.disabled=!trackEditing.history.length||layoutLocked();document.getElementById('trackLayoutRedo').disabled=!trackEditing.redo.length||layoutLocked();document.getElementById('trackLayoutStatus').textContent='拖动片段移动，拖两侧裁剪 · 剪刀点击或双击切开 · Delete 删除选中片段';}
function arrangementTrackClipHtml(track,duration){
 const regions=timelineRegions(track),trackId=escapeHtml(track.id),name=escapeHtml(track.name);
 const endAt=Math.max(0,...regions.map(region=>region.end))/duration*100;
 const addAt=regions.length?`clamp(2px, calc(${endAt}% + 3px), calc(100% - 24px))`:'calc(100% - 24px)';
 const add=`<button class="track-region-add" type="button" data-region-add="${trackId}" style="left:${addAt}" title="在同轨下一小节添加空片段" aria-label="向 ${name} 添加片段">＋</button>`;
 if(!regions.length)return `<div class="arrange-clip empty"><div class="arrange-clip-heading"><span>${name}</span></div><button class="arrange-fill-track" type="button" data-fill-track="${trackId}">填入当前旋律</button></div>`+add;
 return regions.map((region,index)=>{
  const handles='<span class="timeline-trim" data-region-edge="start" title="拖动裁剪左边"></span><span class="timeline-trim" data-region-edge="end" title="拖动裁剪右边"></span>';
  const at=Math.min(region.start/duration*100,99.6),end=Math.min(region.end/duration*100,100);
  if(region.kind==='empty')return `<div class="arrange-clip timeline-region draft-region" data-track-shift="${trackId}" data-timeline-region="${index}" style="left:${at}%;width:${Math.max(.4,end-at)}%">
   <button type="button" data-region-edit aria-label="编辑 ${name} 的空片段" title="打开钢琴卷帘">空片段</button>${handles}</div>`;
  const notes=region.kind==='midi'?region.indices.map(i=>({...track.notes[i],start:track.notes[i].start-region.start})):[];
  const audio=region.kind==='audio'?track.audioClips[region.index]:null;
  const audioClips=audio?[{...audio,start:0,peaks:MeldTimelineRegions.visiblePeaks(audio)}]:[];
  return `<div class="arrange-clip timeline-region${track.muted?' muted':''}" data-track-shift="${trackId}" data-timeline-region="${index}" style="left:${at}%;width:${Math.max(.4,end-at)}%">
   <div class="arrange-clip-heading"><span>${name}</span><small>${notes.length?`${notes.length} 音符`:'原声'}</small></div>
   ${trackWaveSvg({notes,audioClips},region.end-region.start)}${handles}
   <div class="track-region-actions">
     <button type="button" class="track-shift-grip" title="左右拖动此片段" aria-label="移动片段 ${name}">↔</button>
     <button type="button" data-region-split title="在播放指针处分割" aria-label="分割片段 ${name}">✂</button>
   </div>
  </div>`;
 }).join('')+add;
}
function setupTrackLayout(){
 setupAiTrackSelection();
 const rename=document.getElementById('renameArrangementTrackDialog'),name=document.getElementById('renameArrangementTrackInput');
 let renameTarget=null;
 els.arrangementTrackHeaders.addEventListener('click',event=>{
  const button=event.target.closest('[data-track-rename]');
  if(!button||layoutLocked())return;
  renameTarget=arrangement.tracks.find(track=>track.id===button.dataset.trackRename);
  if(!renameTarget)return;
  name.value=renameTarget.name;name.setCustomValidity('');
  rename.showModal();name.select();
 });
 name.addEventListener('input',()=>name.setCustomValidity(''));
 document.getElementById('renameArrangementTrackForm').addEventListener('submit',event=>{
  event.preventDefault();
  if(!arrangement.tracks.includes(renameTarget)||layoutLocked()){rename.close();return;}
  const after=name.value.trim(),before=renameTarget.name;
  if(!after){name.setCustomValidity('请输入音轨名称');name.reportValidity();return;}
  if(after!==before){
   recordTrackLayout({kind:'rename',trackId:renameTarget.id,before,after});
   renameTarget.name=after;persistArrangement();renderArrangement();
  }
  rename.close();
 });
 rename.addEventListener('close',()=>{
  [...els.arrangementTrackHeaders.querySelectorAll('[data-track-rename]')]
   .find(button=>button.dataset.trackRename===renameTarget?.id)?.focus({preventScroll:true});
  renameTarget=null;
 });
 const regionMenu=document.getElementById('trackRegionMenu');
 const loopCount=document.getElementById('trackRegionRepeatCount');
 let menuTarget=null;
 els.arrangementLanes.addEventListener('contextmenu',event=>{
  const clip=event.target.closest('[data-timeline-region]');
  if(!clip||layoutLocked())return;
  const track=arrangement.tracks.find(item=>item.id===clip.dataset.trackShift);
  const region=track&&timelineRegions(track)[Number(clip.dataset.timelineRegion)];
  if(!region||region.kind==='empty')return;
  event.preventDefault();
  selectArrangementTrack(track.id,{restartLoop:false});
  menuTarget={track,region};
  loopCount.value='1';
  regionMenu.showPopover();
  const {width,height}=regionMenu.getBoundingClientRect();
  regionMenu.style.left=`${Math.max(4,Math.min(event.clientX,window.innerWidth-width-4))}px`;
  regionMenu.style.top=`${Math.max(4,Math.min(event.clientY,window.innerHeight-height-4))}px`;
  loopCount.focus({preventScroll:true});
  loopCount.select();
 });
 document.getElementById('trackRegionRepeatForm').addEventListener('submit',event=>{
  event.preventDefault();
  regionMenu.hidePopover();
  if(!menuTarget||layoutLocked())return;
  const {track,region}=menuTarget;
  if(!arrangement.tracks.includes(track))return;
  const nextStart=timelineRegions(track).find(item=>item.start>region.start)?.start??7200;
  const before=trackContentSnapshot(track);
  const next=MeldTimelineRegions.repeat(before,region,Number(loopCount.value),240/arrangement.baseBpm,
   arrangement.baseBpm/arrangement.bpm,nextStart,()=>makeId('region'));
  if(next===before){showToast('后面没有足够空间，请先移开下一片段');return;}
  const resume=arrangement.isPlaying||arrangement.loadingAudio,position=arrangement.playhead;
  if(resume)stopArrangementPlayback(false);
  Object.assign(track,next);
  commitTrackShift(track,before);
  if(resume)playArrangement(position);
  showToast('已在当前音轨重复片段，可撤销');
 });
 els.arrangementLanes.addEventListener('click',event=>{
  if(layoutLocked()||trackEditing.drag)return;
  const add=event.target.closest('[data-region-add]'),edit=event.target.closest('[data-region-edit]');
  if(add||edit){
   const clip=edit?.closest('[data-timeline-region]');
   const track=arrangement.tracks.find(item=>item.id===(add?.dataset.regionAdd||clip?.dataset.trackShift));
   if(!track)return;
   const bar=240/arrangement.baseBpm,regions=timelineRegions(track);
   const start=add?Math.ceil((Math.max(0,...regions.map(region=>region.end))-.00001)/bar)*bar:
    regions[Number(clip.dataset.timelineRegion)]?.start;
   if(!Number.isFinite(start)||start+bar>7200){showToast('已达到编曲时间上限');return;}
   selectArrangementTrack(track.id,{restartLoop:false});
   if(add){
    const before=trackContentSnapshot(track);
    track.midiDrafts=[...before.midiDrafts,{id:makeId('region'),start,duration:bar}];
    commitTrackShift(track,before);
   }
   window.MeldArrangementRoll?.editFrom(start,bar);
   return;
  }
  const clip=event.target.closest('[data-timeline-region]');
  if(event.target.closest('[data-region-split]'))splitTimelineClip(clip);
  else if(timelineScissors&&clip&&!event.target.closest('button'))splitTimelineClip(clip,event.clientX);
  else if(!event.target.closest('button'))selectTimelineClip(clip);
 });
 els.arrangementLanes.addEventListener('dblclick',event=>{
  if(!timelineScissors&&!event.target.closest('button'))splitTimelineClip(event.target.closest('[data-timeline-region]'),event.clientX);
 });
 document.getElementById('timelineScissors').addEventListener('click',()=>setTimelineScissors(!timelineScissors));
 document.getElementById('aiTrackSelectTool').addEventListener('click',()=>setTimelineScissors(false));
 document.getElementById('timelineDeleteRegion').addEventListener('click',deleteTimelineClip);
 document.addEventListener('keydown',event=>{
  if(state.currentView!=='arrangement'||!selectedTimelineClip?.isConnected||document.body.classList.contains('editing-track-detail')||
    event.target.closest('input,textarea,select,[contenteditable],dialog,#assistantSidebar,.editable-piano-roll'))return;
  if(event.key==='Delete'){event.preventDefault();deleteTimelineClip();}
  if(event.key==='Escape')selectTimelineClip(null);
 });
 for(const target of [els.arrangementTrackHeaders,els.arrangementLanes]){target.addEventListener('pointerdown',beginTrackLayoutDrag);target.addEventListener('pointermove',moveTrackLayoutDrag);target.addEventListener('pointerup',event=>endTrackLayoutDrag(event));target.addEventListener('pointercancel',event=>endTrackLayoutDrag(event,true));target.addEventListener('lostpointercapture',event=>endTrackLayoutDrag(event,true));target.addEventListener('click',event=>{if(trackEditing.suppressClick){event.preventDefault();event.stopImmediatePropagation();}},true);}
 document.addEventListener('click',event=>{
  if(trackEditing.suppressClick||state.currentView!=='arrangement'||document.body.classList.contains('editing-track-detail'))return;
  const path=event.composedPath();
  const row=path.find(node=>node.matches?.('.arrange-track-header[data-track-id], .arrange-lane[data-track-id]'));
  if(row){
   const changesPlayback=event.target.closest('[data-track-mute],[data-track-solo],[data-track-delete]');
   selectArrangementTrack(row.dataset.trackId,{restartLoop:!changesPlayback});
  }else if(!path.some(node=>node.matches?.('.timeline-topline,.timeline-utility-panels,.track-list-actions,.arrangement-editor,#trackRegionMenu'))){
   const marked=aiSelectedTracks(), focused=selectedArrangementTrack();
   if(event.target.closest('#arrangementBarLoopForm')){
    const ids=marked.length?marked.map(track=>track.id):focused?[focused.id]:[];
    if(ids.length)barLoopTargets=ids;
   }else barLoopTargets=[];
   if(event.target.closest('#assistantSidebar,#assistantReadingDialog')&&marked.length&&assistantComposeScope==='track'){
    assistantTrackTargets={projectId:state.activeProjectId,ids:marked.map(track=>track.id)};
   }else if(!event.target.closest('#assistantSidebar,#assistantReadingDialog'))assistantTrackTargets=null;
   aiTrackSelection.ids.clear();
   setAiTrackSelectionTool(false);
   selectArrangementTrack(null,{restartLoop:false});
   syncAiTrackSelection();
   renderAssistantState();
  }
 },true);
 els.arrangementTrackHeaders.addEventListener('keydown',event=>{const handle=event.target.closest('[data-track-drag]');if(handle&&['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();selectArrangementTrack(handle.dataset.trackDrag);const index=arrangement.tracks.findIndex(t=>t.id===handle.dataset.trackDrag);reorderArrangementTrack(handle.dataset.trackDrag,index+(event.key==='ArrowUp'?-1:1));[...els.arrangementTrackHeaders.querySelectorAll('[data-track-drag]')].find(el=>el.dataset.trackDrag===handle.dataset.trackDrag)?.focus();}});
 document.getElementById('trackLayoutUndo').addEventListener('click',()=>undoTrackLayout());document.getElementById('trackLayoutRedo').addEventListener('click',()=>undoTrackLayout(true));
 window.addEventListener('blur',()=>endTrackLayoutDrag(null,true));document.addEventListener('keydown',event=>{if(event.key==='Escape'&&trackEditing.drag){event.preventDefault();endTrackLayoutDrag(null,true);}});
}
