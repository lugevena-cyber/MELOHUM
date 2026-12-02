// AI targets are explicit and independent from the recording/piano-roll focus.
const aiTrackSelection={ids:new Set(),enabled:false,projectId:undefined};
function aiSelectedTracks(){
 if(aiTrackSelection.projectId!==state.activeProjectId){aiTrackSelection.ids.clear();aiTrackSelection.projectId=state.activeProjectId;}
 return arrangement.tracks.filter(track=>aiTrackSelection.ids.has(track.id));
}
function setAiTrackSelection(ids){
 if(typeof arrangementAssistant!=='undefined'&&arrangementAssistant.busy)return;
 const previous=aiSelectedTracks().map(track=>track.id).join();
 if(typeof arrangementAssistant!=='undefined'&&previous!==ids.join())arrangementAssistant.pending=null;
 assistantTrackTargets=null;
 aiTrackSelection.projectId=state.activeProjectId;
 aiTrackSelection.ids=new Set(ids.filter(id=>arrangement.tracks.some(track=>track.id===id)));
 if(typeof assistantComposeScope!=='undefined')assistantComposeScope=aiTrackSelection.ids.size?'track':'song';
 syncAiTrackSelection();
 if(typeof renderAssistantState==='function')renderAssistantState();
}
function syncAiTrackSelection(){
 const selected=aiSelectedTracks(),ids=new Set(selected.map(track=>track.id));
 for(const container of [els.arrangementTrackHeaders,els.arrangementLanes])for(const row of container.querySelectorAll('[data-track-id]'))row.classList.toggle('ai-selected',ids.has(row.dataset.trackId));
 const output=document.getElementById('aiTrackScope');
 if(output)output.textContent=selected.length?`已选 ${selected.length} 轨 · ${selected.map(track=>track.name).join('、')}`:'未选择轨道';
}
function setAiTrackSelectionTool(enabled){
 if(enabled&&typeof setTimelineScissors==='function')setTimelineScissors(false);
 aiTrackSelection.enabled=enabled;
 document.getElementById('aiTrackSelectTool')?.setAttribute('aria-pressed',String(enabled));
 for(const host of [els.arrangementTrackHeaders,els.arrangementLanes])host.classList.toggle('ai-select-tool',enabled);
}
function setupAiTrackSelection(){
 const tool=document.getElementById('aiTrackSelectTool');
 tool.addEventListener('click',()=>{
  if(arrangementAssistant.busy)return;
  setAiTrackSelectionTool(!aiTrackSelection.enabled);
 });
 document.getElementById('clearAllArrangementTracks').addEventListener('click',()=>{
  if(arrangementAssistant.busy||layoutLocked()){showToast('请先结束录制或等待当前 AI 请求完成');return;}
  const ids=new Set(arrangement.tracks.map(track=>track.id));
  if(!ids.size){showToast('当前没有音轨');return;}
  if(!window.confirm(`清空当前编曲的 ${ids.size} 条音轨？可通过「撤销音轨操作」恢复。`))return;
  if(deleteArrangementTracks(ids)){
   arrangementAssistant.pending=null;
   setAiTrackSelection([]);
   setAiTrackSelectionTool(false);
   showToast('已清空音轨，可撤销');
  }
 });
 for(const host of [els.arrangementTrackHeaders,els.arrangementLanes]){
  let drag=null,suppress=false;
  host.addEventListener('pointerdown',event=>{
   if(arrangementAssistant.busy||!aiTrackSelection.enabled||event.button!==0||event.target.closest('button,input,select,textarea,a')||(event.target.closest('[data-timeline-region],[data-track-drag]')&&!event.ctrlKey&&!event.metaKey)||layoutLocked())return;
   event.preventDefault();event.stopImmediatePropagation();
   const box=document.createElement('div');box.className='ai-track-marquee';document.body.append(box);
   drag={id:event.pointerId,x:event.clientX,y:event.clientY,box,initial:event.ctrlKey||event.metaKey?aiSelectedTracks().map(track=>track.id):[],row:event.target.closest('[data-track-id]')?.dataset.trackId,moved:false};
   host.setPointerCapture(event.pointerId);
  },true);
  host.addEventListener('pointermove',event=>{
   if(!drag||event.pointerId!==drag.id)return;
   event.preventDefault();event.stopImmediatePropagation();
   const left=Math.min(drag.x,event.clientX),top=Math.min(drag.y,event.clientY),right=Math.max(drag.x,event.clientX),bottom=Math.max(drag.y,event.clientY);
   if(Math.hypot(right-left,bottom-top)<5&&!drag.moved)return;
   drag.moved=true;Object.assign(drag.box.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});
   const hits=[...host.querySelectorAll('[data-track-id]')].filter(row=>{const r=row.getBoundingClientRect();return r.right>left&&r.left<right&&r.bottom>top&&r.top<bottom;}).map(row=>row.dataset.trackId);
   setAiTrackSelection([...new Set([...drag.initial,...hits])]);
  },true);
  const finish=(event,cancel=false)=>{
   if(!drag||event.pointerId!==drag.id)return;
   const saved=drag;drag=null;saved.box.remove();
   if(cancel)setAiTrackSelection(saved.initial);
   else if(!saved.moved){const ids=new Set(saved.initial);if(saved.row){if(ids.has(saved.row))ids.delete(saved.row);else ids.add(saved.row);}setAiTrackSelection([...ids]);}
   if(host.hasPointerCapture(event.pointerId))host.releasePointerCapture(event.pointerId);
   suppress=true;setTimeout(()=>{suppress=false;},0);event.stopImmediatePropagation();
  };
  host.addEventListener('pointerup',event=>finish(event),true);
  host.addEventListener('pointercancel',event=>finish(event,true),true);
  host.addEventListener('lostpointercapture',event=>finish(event,true),true);
  host.addEventListener('click',event=>{if(suppress){event.preventDefault();event.stopImmediatePropagation();}},true);
 }
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.target.closest('input,textarea,[contenteditable]'))setAiTrackSelection([]);});
 syncAiTrackSelection();
}
