/* Input interpretation is independent from the instrument chosen for playback. */
const recognitionUI={source:null,undo:[],lastInstrument:'guitar'};
function currentRecognitionProfile(){return window.MeldPitchAnalysis.profile(state.recognitionProfile).id;}
function recognitionSnapshot(){return JSON.parse(JSON.stringify({notes:state.notes,samples:state.samples,key:state.key,duration:state.duration,notesEdited:state.notesEdited,analysisProfile:state.analysisProfile,analysisOnsetFirst:state.analysisOnsetFirst,rhythmHits:state.rhythmHits,sourceType:state.sourceType,sourceName:state.sourceName}));}
function restoreRecognitionSnapshot(snapshot){Object.assign(state,JSON.parse(JSON.stringify(snapshot)));melodyEditor.rebuild=true;melodyEditor.blank=Boolean(state.rhythmHits?.length);if(state.key)updateAnalysisUI(state.key,state.notes,state.duration);else resetAnalysis();MeldWorkspaceUI.setStudioCapture({canPlay:!(!state.notes.length), stageStateText:'已恢复上次解析', stageDetail:`${state.notes.length} 个音符 · ${state.rhythmHits?.length||0} 个节奏标记`});syncStudioActionState();drawVisualizer(0);}
function recognitionOnsetPreference(){
  const family=window.MeldPitchAnalysis.profile(state.recognitionProfile).family;
  try{const saved=localStorage.getItem('meld.recognition.onset-first.v2.'+family);if(saved!==null)return saved==='true';}catch{}
  return family==='instrument';
}
function setRecognitionProfile(id){
  state.recognitionProfile=window.MeldPitchAnalysis.profile(id).id;
  state.recognitionOnsetFirst=recognitionOnsetPreference();
  if(state.recognitionProfile!=='vocal')recognitionUI.lastInstrument=state.recognitionProfile;
  try{localStorage.setItem('meld.recognition.profile.v1',state.recognitionProfile);}catch{}
  renderRecognitionControls();
}
function renderRecognitionControls(){
  if(!document.getElementById('studioRecognitionControls'))return;
  if(recognitionUI.source!==state.audioBlob){recognitionUI.source=state.audioBlob;recognitionUI.undo=[];}
  const cfg=window.MeldPitchAnalysis.profile(state.recognitionProfile);
  const instrumentMode=cfg.family==='instrument',busy=state.isRecording||state.isAnalyzing;
  if(instrumentMode)recognitionUI.lastInstrument=cfg.id;
  MeldWorkspaceUI.setStudioCapture({recordDisabled:state.isAnalyzing, uploadDisabled:busy});
  const onsetFirst=state.recognitionOnsetFirst!==false;
  const hint=onsetFirst
    ?instrumentMode?'按每次起音切分，取第一个稳定音高，延音保留在同一个音符里。':'适合 Bang、Da 等重复断唱。每次发声取主要发声段的中位音高。'
    :cfg.hint;
  const current=state.analysisProfile?window.MeldPitchAnalysis.profile(state.analysisProfile).label:'尚未解析';
  const segmentation=state.analysisProfile?(state.analysisOnsetFirst?' · 每次发音一个音符':' · 按音高变化细分'):'';
  const changed=state.analysisProfile&&(state.analysisProfile!==cfg.id||Boolean(state.analysisOnsetFirst)!==onsetFirst);
  MeldWorkspaceUI.updateRecognitionView({
    busy,instrumentMode,instrument:recognitionUI.lastInstrument,onsetFirst,hint,
    result:`当前结果：${current}${segmentation}${changed?' · 重新解析后应用新设置':''}`,
    canReanalyze:Boolean(state.audioBlob||state.audioBuffer),canUndo:recognitionUI.undo.length>0,
    hits:(state.rhythmHits||[]).map(({start})=>({start})),
  });
}
function assignRhythmPitch(index,midi){
  const hit=state.rhythmHits?.[index];if(!hit||!pitchEditingAvailable())return;
  if(!Number.isInteger(midi)||midi<24||midi>96)return;
  stopMelodyPlayback();ensureEditorKey();syncPitchEditorSource();const before=editorSnapshot();
  state.notes.push({midi,start:hit.start,duration:Math.max(.04,hit.duration),confidence:1,manualEdited:true,velocity:Math.max(.25,Math.min(1,hit.strength||.7))});
  state.rhythmHits.splice(index,1);melodyEditor.selected=state.notes.length-1;melodyEditor.rebuild=true;commitEditorChange(before);renderRecognitionControls();
}
function drawRecognitionRhythm(ctx,g){
  if(state.view!=='pitch'||!state.rhythmHits?.length)return;
  ctx.save();ctx.fillStyle='#e8cf79';ctx.font='9px sans-serif';
  for(const hit of state.rhythmHits){if(hit.start>g.visibleDuration)continue;const x=g.timeToX(hit.start),y=g.pad.top+g.plotHeight-10;ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+4,y);ctx.lineTo(x,y+5);ctx.lineTo(x-4,y);ctx.closePath();ctx.fill();}
  ctx.fillText('◆ 未定音高的节奏起音',g.pad.left+5,g.pad.top+g.plotHeight-22);ctx.restore();
}
async function reanalyzeRecognition(){
  if(state.isRecording||state.isAnalyzing||(!state.audioBlob&&!state.audioBuffer))return;
  const before=recognitionSnapshot(),blob=state.audioBlob;
  stopMelodyPlayback();stopSourcePlayback();state.isAnalyzing=true;renderRecognitionControls();MeldWorkspaceUI.setStudioCapture({recordDisabled:true, uploadDisabled:true});
  try{
    const buffer=state.audioBuffer||(blob?await getAudioContext().decodeAudioData(await blob.arrayBuffer()):null);
    if(!buffer)throw new Error('没有可重新解析的原声');state.audioBuffer=buffer;
    const success=await analyzeAudioBuffer(buffer,state.sourceType||'record',before.key?.manual?before.key:null);
    if(success){recognitionUI.undo.push(before);if(recognitionUI.undo.length>5)recognitionUI.undo.shift();showToast('已按所选模式重新解析；可用「撤销解析」恢复之前的结果');}
    else restoreRecognitionSnapshot(before);
  }catch(error){restoreRecognitionSnapshot(before);showToast('重新解析未完成：'+error.message);}
  finally{state.isAnalyzing=false;MeldWorkspaceUI.setStudioCapture({recordDisabled:false, uploadDisabled:false});renderRecognitionControls();syncStudioActionState();drawVisualizer(0);}
}
function setupRecognitionControls(){
  const instruments=Object.values(window.MeldPitchAnalysis.profiles)
    .filter(profile=>profile.family==='instrument')
    .map(profile=>({value:profile.id,label:profile.label}));
  const pitches=Array.from({length:73},(_,i)=>({value:String(i+24),label:pitchLabel(i+24)}));
  MeldWorkspaceUI.setRecognitionOptions(instruments,pitches);
  try{state.recognitionProfile=window.MeldPitchAnalysis.profile(localStorage.getItem('meld.recognition.profile.v1')).id;}catch{}
  state.recognitionOnsetFirst=recognitionOnsetPreference();
  renderRecognitionControls();
}


function setRecognitionOnsetPreference(checked) {
  state.recognitionOnsetFirst = checked;
  try {
    const family = window.MeldPitchAnalysis.profile(state.recognitionProfile).family;
    localStorage.setItem('meld.recognition.onset-first.v2.' + family, String(checked));
  } catch {}
  renderRecognitionControls();
}

function undoRecognitionAnalysis() {
  if (!recognitionUI.undo.length || state.isRecording || state.isAnalyzing) return;
  stopMelodyPlayback();
  restoreRecognitionSnapshot(recognitionUI.undo.pop());
  renderRecognitionControls();
}
