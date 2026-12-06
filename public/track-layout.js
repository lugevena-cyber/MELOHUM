let trackDrag;
const trackLayoutHistory=MeldArrangementEdit.createHistory();

function selectedArrangementTrack(){
 return arrangementDocument.selectedTrack();
}

function syncArrangementTrackSelection(){
 syncAiTrackSelection();
}

function selectArrangementTrack(id,{restartLoop=true}={}){
 if(!arrangementDocument.selectTrack(id))return;
 syncArrangementTrackSelection();
 renderPerformanceKeyboard();
 renderTrackChannelStrip();
 window.MeldArrangementRoll?.render();
 renderArrangementSectionControls();
 if(restartLoop && sectionLoopEnabled && !layoutLocked() && (arrangement.isPlaying||arrangement.loadingAudio)){
  playArrangement(arrangement.playhead);
 }
}
const {contentStart:trackContentStart,snapshot:trackContentSnapshot,shiftContent:shiftedTrackContent}=MeldArrangementEdit;
function layoutLocked(){return Boolean(performanceInput.recording||performanceInput.preparing);}
function recordTrackLayout(action){
 trackLayoutHistory.useProject(state.activeProjectId);
 trackLayoutHistory.record(action);
}
function reorderArrangementTrack(id,index,record=true){
 if(layoutLocked())return false;
 const before=arrangement.tracks.map(track=>track.id);
 if(!MeldArrangementEdit.moveTrack(arrangement.tracks,id,index))return false;
 if(record)recordTrackLayout({kind:'order',before,after:arrangement.tracks.map(track=>track.id)});
 persistArrangement();renderArrangement();return true;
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
 if(layoutLocked()||trackDrag?.active)return 0;
 const before=arrangement.tracks.map(track=>track.id);
 const removed=arrangement.tracks.filter(track=>ids.has(track.id)).map(cloneArrangementTrackData);
 if(!removed.length)return 0;
 releasePerformanceKeys();
 stopArrangementPlayback(false);
 arrangement.tracks=arrangement.tracks.filter(track=>!ids.has(track.id));
 recordTrackLayout({kind:'delete',before,removed});
 if(ids.has(arrangementDocument.selection.getState().trackId))arrangementDocument.selectTrack(null);
 calculateArrangementDuration();persistArrangement();renderArrangement();
 return removed.length;
}
function undoTrackLayout(redo=false){
 if(layoutLocked()||trackDrag?.active)return;
 trackLayoutHistory.useProject(state.activeProjectId);
 const result=trackLayoutHistory.step(redo,arrangement.tracks,{
  releaseKeys:releasePerformanceKeys,
  stop:()=>stopArrangementPlayback(false),
  clearSelection(ids){if(ids.has(arrangementDocument.selection.getState().trackId))arrangementDocument.selectTrack(null);},
  clone:cloneArrangementTrackData,
 });
 if(!result)return;
 if(result.error){showToast(result.error);return;}
 arrangement.tracks=result.tracks;
 calculateArrangementDuration();persistArrangement();renderArrangement();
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
 if(layoutLocked()||trackDrag?.active)return;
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
function renderTrackLayoutState(){if(selectedTimelineClip&&!selectedTimelineClip.isConnected)selectTimelineClip(null);trackLayoutHistory.useProject(state.activeProjectId);const undo=document.getElementById('trackLayoutUndo');if(!undo)return;undo.disabled=!trackLayoutHistory.canUndo||layoutLocked();document.getElementById('trackLayoutRedo').disabled=!trackLayoutHistory.canRedo||layoutLocked();document.getElementById('trackLayoutStatus').textContent='拖动片段移动，拖两侧裁剪 · 剪刀点击或双击切开 · Delete 删除选中片段';}
function setupTrackLayout(){
 setupAiTrackSelection();
 const rename=document.getElementById('renameArrangementTrackDialog');
 els.arrangementTrackHeaders.addEventListener('click',event=>{
  const button=event.target.closest('[data-track-rename]');
  if(!button||layoutLocked())return;
  const target=arrangement.tracks.find(track=>track.id===button.dataset.trackRename);
  if(!target)return;
  MeldWorkspaceUI.openEditor(rename,{
   title:'重命名音轨',submitLabel:'保存名称',openStyle:'header',formId:'renameArrangementTrackForm',
   fields:[{name:'renameArrangementTrackInput',label:'音轨名称',value:target.name,maxLength:60}],
   submit:data=>{
    if(arrangement.tracks.includes(target)&&!layoutLocked()){
     const after=String(data.get('renameArrangementTrackInput')).trim(),before=target.name;
     if(after!==before){
      recordTrackLayout({kind:'rename',trackId:target.id,before,after});
      target.name=after;persistArrangement();renderArrangement();
     }
    }
    rename.close();
   },
   onClose:()=>[...els.arrangementTrackHeaders.querySelectorAll('[data-track-rename]')]
    .find(button=>button.dataset.trackRename===target.id)?.focus({preventScroll:true}),
  });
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
  if(layoutLocked()||trackDrag?.active)return;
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
 trackDrag=MeldWorkspaceUI.mountTrackDrag({
  headers:els.arrangementTrackHeaders,lanes:els.arrangementLanes,status:document.getElementById('trackLayoutStatus'),
  snap:document.getElementById('arrangementMoveSnap'),
  context:()=>({tracks:arrangement.tracks,duration:arrangement.duration,baseBpm:arrangement.baseBpm,bpm:arrangement.bpm,
   playing:Boolean(arrangement.isPlaying||arrangement.loadingAudio),position:arrangement.playhead,scissors:timelineScissors}),
  locked:layoutLocked,onLocked:()=>showToast('请先停止分轨录制，再移动音轨'),
  regions:timelineRegions,selectClip:selectTimelineClip,selectTrack:(id,restartLoop)=>selectArrangementTrack(id,{restartLoop}),
  snapshot:trackContentSnapshot,nextId:()=>makeId('region'),
  stop:()=>{releasePerformanceKeys();stopArrangementPlayback(false);},
  resume:position=>{if(state.currentView==='arrangement')void playArrangement(position);},
  commit:(track,before,next)=>{Object.assign(track,next);commitTrackShift(track,before);},
  reorder:reorderArrangementTrack,refresh:renderTrackLayoutState,
 });
 document.addEventListener('click',event=>{
  if(trackDrag?.suppressClick||state.currentView!=='arrangement'||document.body.classList.contains('editing-track-detail'))return;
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
}
