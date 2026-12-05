const workspaceSync={hydrating:false,timer:null,pending:new Map(),materials:new Map(),audio:new Map(),busy:null,error:'',lastSaved:0,owner:null,studioBlob:null,studioAssetId:null,guestStudio:null};
function isLocalBackend(){return ['local','sites'].includes(window.MeldCloud?.provider);}
function accountStorageKey(base){return isLocalBackend()&&cloudSession?.user?.id?base+'.account.'+cloudSession.user.id:base;}
function arrangementStorageKey(){return accountStorageKey(ARRANGEMENT_STORAGE_KEY);}
function labStorageKey(){return accountStorageKey(LAB_STORAGE_KEY);}
function assistantChatStorageKey(){return accountStorageKey('meld.arranger-chat.v1');}
function backendCanSave(){return isLocalBackend()&&Boolean(cloudSession?.user?.id)&&!workspaceSync.hydrating;}
let updateAccountStorage;
function renderBackendStatus(){
 updateAccountStorage?.({
  enabled:isLocalBackend(),online:Boolean(cloudSession),busy:Boolean(workspaceSync.busy),
  importing:Boolean(workspaceSync.importing||materialLibrary.busy),
  dirty:Boolean(workspaceSync.pending.size||workspaceSync.materials.size),
  error:workspaceSync.error,lastSaved:workspaceSync.lastSaved,
 });
}
function scheduleBackendSave(){window.clearTimeout(workspaceSync.timer);workspaceSync.timer=window.setTimeout(()=>flushBackendWorkspace().catch(()=>{}),700);renderBackendStatus();}
function queueBackendDocument(kind,payload){if(!backendCanSave())return;workspaceSync.pending.set(kind+':'+payload.id,{kind,payload:MeldMaterialCore.clone(payload)});try{localStorage.setItem(accountStorageKey('meld.pending.'+kind+'.'+payload.id),JSON.stringify(payload));}catch{}scheduleBackendSave();}
function queueBackendMaterial(meta,asset){if(!backendCanSave())return;workspaceSync.materials.set(meta.id,MeldMaterialCore.clone(meta));if(asset)workspaceSync.audio.set(asset.id,asset);scheduleBackendSave();}
function queueBackendStudio(){if(!backendCanSave()||state.isRecording||state.isAnalyzing)return;let audioAssetId=null;if(state.audioBlob){if(workspaceSync.studioBlob!==state.audioBlob){workspaceSync.studioBlob=state.audioBlob;workspaceSync.studioAssetId=makeId('studio-audio');const asset={id:workspaceSync.studioAssetId,blob:state.audioBlob};workspaceSync.audio.set(workspaceSync.studioAssetId,asset);materialStoreAudio(asset).catch(()=>{});}audioAssetId=workspaceSync.studioAssetId;}queueBackendDocument('drafts',{id:'studio',notes:state.notes,recognitionProfile:state.analysisProfile||state.recognitionProfile,recognitionOnsetFirst:state.analysisOnsetFirst??(state.recognitionOnsetFirst!==false),rhythmHits:state.rhythmHits||[],key:state.key,instrument:state.instrument,duration:state.duration,tempo:Number(els.tempoInput.value)||84,sourceName:state.sourceName,audioAssetId,updatedAt:Date.now()});}
function cacheBackendCollection(kind,items){if(!isLocalBackend()||!cloudSession)return;try{localStorage.setItem(accountStorageKey('meld.recovery.'+kind),JSON.stringify(items));}catch{}}
async function flushBackendWorkspace(){
 if(!backendCanSave())return;if(workspaceSync.busy){await workspaceSync.busy;if(workspaceSync.pending.size||workspaceSync.materials.size||workspaceSync.audio.size)return flushBackendWorkspace();return;}
 window.clearTimeout(workspaceSync.timer);const owner=cloudSession.user.id,docs=new Map(workspaceSync.pending),materials=new Map(workspaceSync.materials),audio=new Map(workspaceSync.audio);workspaceSync.error='';
 const stillOwner=()=>cloudSession?.user.id===owner&&workspaceSync.owner===owner;
 const work=(async()=>{
  for(const [id,asset]of audio){if(!stillOwner())return;await window.MeldCloud.putAudioAsset(id,asset.blob);if(stillOwner()&&workspaceSync.audio.get(id)===asset)workspaceSync.audio.delete(id);}
  if(!stillOwner())return;
  if(materials.size){await window.MeldCloud.saveDocuments('materials',[...materials.values()]);for(const [id,item]of materials)if(workspaceSync.materials.get(id)===item)workspaceSync.materials.delete(id);}
  for(const kind of ['drafts','settings','chats']){const rows=[...docs.values()].filter(item=>item.kind===kind);if(!rows.length)continue;if(!stillOwner())return;await window.MeldCloud.saveDocuments(kind,rows.map(item=>item.payload));for(const row of rows)if(workspaceSync.pending.get(kind+':'+row.payload.id)===row){workspaceSync.pending.delete(kind+':'+row.payload.id);try{localStorage.removeItem(accountStorageKey('meld.pending.'+kind+'.'+row.payload.id));}catch{}}}
  if(stillOwner()){workspaceSync.lastSaved=Date.now();updateCloudState('connected');}
 })();workspaceSync.busy=work;renderBackendStatus();
 try{await work;}catch(error){if(stillOwner()){workspaceSync.error=error.message;updateCloudState('error');}throw error;}finally{workspaceSync.busy=null;renderBackendStatus();}
}
async function switchMaterialOwner(owner){
 if(materialLibrary.busy)throw new Error('素材正在保存，请完成后再切换账户');stopMaterialOriginal();if(materialLibrary.db)materialLibrary.db.close();materialLibrary.db=null;materialLibrary.opening=null;materialLibrary.databaseName=owner?'meld.materials.user.'+owner:'meld.materials.v1';materialLibrary.items=[];materialLibrary.selected=null;materialLibrary.history=[];materialLibrary.buffers.clear();materialLibrary.decoding.clear();await refreshMaterialLibrary();
}
function clearAccountTransient(){stopGrandPianoAudition();clearSessionData(true,true);arrangement.tracks=[];arrangement.sections=[];arrangement.templateMeta=null;arrangement.playhead=0;arrangement.duration=12;performanceInput.history=[];performanceInput.trackId=null;arrangementAssistant.messages=[];arrangementAssistant.history=[];arrangementAssistant.lastAffected=[];arrangementAssistant.pending=null;document.getElementById('assistantPlan').hidden=true;workspaceSync.studioBlob=null;workspaceSync.studioAssetId=null;}
async function loadLocalWorkspace(){
 const owner=cloudSession.user.id;if(!workspaceSync.owner)workspaceSync.guestStudio={notes:state.notes.map(n=>({...n})),key:state.key,instrument:state.instrument,duration:state.duration,tempo:Number(els.tempoInput.value)||84,sourceName:state.sourceName,recognitionProfile:state.analysisProfile||state.recognitionProfile,recognitionOnsetFirst:state.analysisOnsetFirst??(state.recognitionOnsetFirst!==false),rhythmHits:state.rhythmHits||[],blob:state.audioBlob};
 workspaceSync.hydrating=true;window.clearTimeout(workspaceSync.timer);workspaceSync.pending.clear();workspaceSync.materials.clear();workspaceSync.audio.clear();workspaceSync.owner=owner;workspaceSync.error='';
 clearAccountTransient();projects=[];customPatches=[];await switchMaterialOwner(owner);
 try{
  const [remoteProjects,patches,materials,drafts,settings,chats]=await Promise.all(['projects','patches','materials','drafts','settings','chats'].map(kind=>window.MeldCloud.fetchDocuments(kind)));
  if(cloudSession?.user.id!==owner)return;projects=remoteProjects;customPatches=patches;
  for(const raw of materials){try{const meta=MeldMaterialCore.validate(raw);await putMaterialRecord(meta,null,{sync:false});}catch{}}
  const draft=drafts.find(item=>item.id==='main');if(draft){Object.assign(arrangement,{tracks:draft.tracks||[],bpm:draft.bpm||84,baseBpm:draft.baseBpm||84,sections:draft.sections||[],templateMeta:draft.templateMeta||null,duration:draft.duration||12});state.activeProjectId=projects.some(project=>project.id===draft.activeProjectId)?draft.activeProjectId:null;}
  const studio=drafts.find(item=>item.id==='studio');if(studio){state.notes=(studio.notes||[]).map(n=>({...n}));state.key=studio.key||null;state.duration=studio.duration||8;state.sourceName=studio.sourceName||'';state.recognitionProfile=window.MeldPitchAnalysis.profile(studio.recognitionProfile).id;state.analysisProfile=state.recognitionProfile;state.analysisOnsetFirst=studio.recognitionOnsetFirst===true;state.recognitionOnsetFirst=studio.recognitionOnsetFirst!==false;state.rhythmHits=(studio.rhythmHits||[]).map(h=>({...h}));state.notesEdited=true;els.tempoInput.value=String(studio.tempo||84);selectInstrument(studio.instrument||'piano');if(studio.audioAssetId){const blob=await window.MeldCloud.fetchAudioAsset(studio.audioAssetId);if(blob){state.audioBlob=blob;state.audioUrl=URL.createObjectURL(blob);els.sourceAudio.src=state.audioUrl;els.sourceFileName.textContent=state.sourceName||'账户原声';els.sourceFileMeta.textContent='已从云端数据库恢复';els.sourcePlayer.classList.add('visible');workspaceSync.studioBlob=blob;workspaceSync.studioAssetId=studio.audioAssetId;}}}
  const savedLab=settings.find(item=>item.id==='lab');if(savedLab&&LAB_DEFAULTS[savedLab.instrument]){Object.assign(labState,{instrument:savedLab.instrument,params:{...LAB_DEFAULTS[savedLab.instrument],...savedLab.params},presetName:savedLab.presetName||'账户音色',presetMeta:savedLab.presetMeta||'SAVED'});}
  const chat=chats.find(item=>item.id==='main');arrangementAssistant.messages=(chat?.messages||[]).filter(item=>['user','assistant'].includes(item.role)&&typeof item.text==='string').slice(-20);
  workspaceSync.lastSaved=Date.now();renderProjects();renderMyPatches();renderInstruments();syncLabControls();renderAssistantMessages();renderAssistantState();renderArrangement();await refreshMaterialLibrary();drawVisualizer(0);updateCloudState('connected');
 }catch(error){workspaceSync.error=error.message;updateCloudState('error');throw error;}
 finally{workspaceSync.hydrating=false;updatePitchEditUI();syncStudioActionState();renderBackendStatus();}
}
async function leaveLocalWorkspace(){
 workspaceSync.hydrating=true;window.clearTimeout(workspaceSync.timer);workspaceSync.pending.clear();workspaceSync.materials.clear();workspaceSync.audio.clear();workspaceSync.owner=null;clearAccountTransient();await switchMaterialOwner(null);loadProjects();loadCustomPatches();loadArrangement();restoreLabSettings();try{arrangementAssistant.messages=JSON.parse(sessionStorage.getItem(assistantChatStorageKey())||'[]');}catch{}renderAssistantMessages();renderAssistantState();workspaceSync.error='';workspaceSync.lastSaved=0;workspaceSync.hydrating=false;renderBackendStatus();
}
async function importGuestData(){
 if(!backendCanSave()||materialLibrary.busy||workspaceSync.importing)return;workspaceSync.importing=true;renderBackendStatus();try{const {readGuestMaterialSnapshot}=await import('./material-storage.mjs');const guest=await readGuestMaterialSnapshot(),audioIds=new Map();
  for(const asset of guest.audio){const id=makeId('import-audio');audioIds.set(asset.id,id);const copied={...asset,id};await materialStoreAudio(copied);workspaceSync.audio.set(id,copied);}
  const patchIds=new Map();let storedPatches=[];try{storedPatches=JSON.parse(localStorage.getItem(CUSTOM_PATCHES_STORAGE_KEY)||'[]');}catch{}
  for(const patch of storedPatches){const copied={...patch,id:makeId('patch'),name:patch.name+' · 导入'};patchIds.set('custom:'+patch.id,'custom:'+copied.id);customPatches.push(copied);}
  const remapTrack=track=>({...MeldMaterialCore.clone(track),instrument:patchIds.get(track.instrument)||track.instrument,audioClips:(track.audioClips||[]).map(clip=>({...clip,id:makeId('clip'),audioAssetId:audioIds.get(clip.audioAssetId)||clip.audioAssetId}))});
  for(const raw of guest.materials){const meta=MeldMaterialCore.validate({...raw,id:makeId('material'),instrument:patchIds.get(raw.instrument)||raw.instrument,audio:raw.audio?{...raw.audio,id:audioIds.get(raw.audio.id)||raw.audio.id}:null});await putMaterialRecord(meta,null);}
  let storedProjects=[];try{storedProjects=JSON.parse(localStorage.getItem(PROJECT_STORAGE_KEY)||'[]');}catch{}
  for(const project of storedProjects)projects.push({...MeldMaterialCore.clone(project),id:makeId(),title:project.title+' · 导入',instrument:patchIds.get(project.instrument)||project.instrument,arrangement:(project.arrangement||[]).map(remapTrack)});
  const guestDraft=JSON.parse(localStorage.getItem(ARRANGEMENT_STORAGE_KEY)||'null');if(guestDraft?.tracks?.length)projects.push({id:makeId(),title:'导入的访客编曲',memo:'从本机访客草稿导入',notes:[],instrument:'piano',instrumentName:'三角钢琴',tempo:guestDraft.bpm||84,duration:guestDraft.duration||12,openView:'arrangement',arrangement:guestDraft.tracks.map(remapTrack),arrangementBpm:guestDraft.bpm||84,arrangementBaseBpm:guestDraft.baseBpm||84,arrangementSections:guestDraft.sections||[],arrangementTemplate:guestDraft.templateMeta||null,createdAt:Date.now(),updatedAt:Date.now()});
  await Promise.all([window.MeldCloud.upsertProjects(projects),window.MeldCloud.upsertPatches(customPatches)]);await flushBackendWorkspace();renderProjects();renderMyPatches();renderInstruments();await refreshMaterialLibrary();showToast('访客作品、音色与素材已复制到当前账户，访客原件保留');
 }catch(error){workspaceSync.error=error.message;showToast('导入未完成：'+error.message);}finally{workspaceSync.importing=false;renderBackendStatus();}
}
async function exportBackendRecovery(){const cached={};if(cloudSession){for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key.endsWith('.account.'+cloudSession.user.id)&&(key.startsWith('meld.pending.')||key.startsWith('meld.recovery.')))try{cached[key]=JSON.parse(localStorage.getItem(key));}catch{}}}const payload={format:'meld.local-recovery.v1',exportedAt:Date.now(),cached,projects,patches:customPatches,arrangement:arrangementTemplateSnapshot(),pending:[...workspaceSync.pending.values()],materials:[...workspaceSync.materials.values()]},url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='Melohum-编辑数据备份.json';link.click();window.setTimeout(()=>URL.revokeObjectURL(url),2000);showToast('编辑数据已备份；原声请另用素材备份导出');}
function setupBackendWorkspace(){if(isLocalBackend()){document.querySelector('.auth-footnote').textContent='邮箱账户和 ChatGPT 账户分别保存数据，不会因邮箱相同自动合并。访客创作可手动导入。';document.getElementById('arrangementFooterStorage').textContent='访客草稿保存在浏览器；登录后自动保存到云端账户数据库';}else{document.querySelector('.auth-footnote').textContent=typeof location!=='undefined'&&location.protocol==='file:'?'离线文件模式使用浏览器存储；账户数据库请通过启动Melohum.cmd开启。':'作品和素材保存在此浏览器，请导出备份后再换设备。';}updateAccountStorage=MeldWorkspaceUI.mountAccountStorage(document.getElementById('backendAccountHost'),{
 save:async()=>{try{await flushBackendWorkspace();await window.MeldCloud.flush?.();renderBackendStatus();showToast('云端数据库已保存');}catch(error){showToast(error.message);}},
 importGuest:importGuestData,backup:exportBackendRecovery,
});
window.addEventListener('beforeunload',event=>{if(backendCanSave()&&(workspaceSync.busy||workspaceSync.pending.size||workspaceSync.materials.size)){event.preventDefault();event.returnValue='';}});renderBackendStatus();}
