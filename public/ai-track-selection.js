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
 MeldWorkspaceUI.trackSelection.setSelectedTracks(aiSelectedTracks().map(({id,name})=>({id,name})));
}
function setAiTrackSelectionTool(enabled){
 if(enabled&&typeof setTimelineScissors==='function')setTimelineScissors(false);
 aiTrackSelection.enabled=enabled;
 MeldWorkspaceUI.trackSelection.setSelectionTool(enabled);
}
function toggleAiTrackSelection(){
 if(!arrangementAssistant.busy)setAiTrackSelectionTool(!aiTrackSelection.enabled);
 setTimelineScissors(false);
}

function clearArrangementTracksFromToolbar(){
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
}

function setupAiTrackSelection(){
 for(const host of [els.arrangementTrackHeaders,els.arrangementLanes]){
  MeldWorkspaceUI.trackSelection.bindTrackMarquee(host,{
   locked:()=>arrangementAssistant.busy||layoutLocked(),
   selected:()=>aiSelectedTracks().map(track=>track.id),
   select:setAiTrackSelection,
  });
 }
 syncAiTrackSelection();
}
