// Non-destructive note editing; source samples and uploaded audio stay unchanged.
const melodyEditor = { source:null, selected:-1, drag:null,  geometry:null, mode:'move', blank:false, fieldDraft:null, scaleSnap:true,viewport:null };
let studioNoteEdits;
const editorElement = id => document.getElementById(id);
function pitchLabel(midi) {
  const note = noteNameFromMidi(midi,state.key ? usesFlatSpelling(state.key) : false);
  return `${note.name}${note.octave}`;
}
function syncPitchEditorSource() {
  if (melodyEditor.source === state.notes) return;
  melodyEditor.source=state.notes; melodyEditor.selected=-1; melodyEditor.drag=null;
  studioNoteEdits ??= MeldWorkspaceUI.createStudioNoteEdits(state);
  studioNoteEdits.history.clear();
  melodyEditor.viewport=null; melodyEditor.blank=Boolean(state.rhythmHits?.length); melodyEditor.fieldDraft=null;
  MeldWorkspaceUI.controls.renderPitchNodes(editorElement('noteHandles'),[]);
}
function pitchEditingAvailable() { return state.view==='pitch' && !state.isRecording && !state.isAnalyzing; }
function editorSnapshot() { return studioNoteEdits.capture(melodyEditor.selected); }
function restoreEditorSnapshot(snapshot) {
  melodyEditor.selected=studioNoteEdits.restore(snapshot);

}
function commitEditorChange(before,status) {
  if (!studioNoteEdits.changed(before)) return;
  studioNoteEdits.history.record(before);
  state.notesEdited=true; state.demoMode=false;
  if(before.key===state.key)state.duration=Math.max(before.duration||8,8,...state.notes.map(note=>note.start+note.duration+.35));
  updatePitchEditUI(status);
}
function isEditorScaleMidi(midi) { return !melodyEditor.scaleSnap || MeldPianoRollCore.inScale(midi,state.key); }
function clampEditorPitch(midi,chromatic=false,direction=0) {
  return melodyEditor.scaleSnap?MeldPianoRollCore.snapPitch(midi,state.key,direction,24,96):Math.max(24,Math.min(96,Math.round(midi)));
}
function editorDisplayMidi(note){return melodyEditor.drag?.note===note?melodyEditor.drag.visualMidi:note.midi;}
function applyEditorPitch(note,midi) {
  if(note.midi===midi)return;
  note.originalMidi??=note.midi; note.midi=midi; note.manualEdited=true;
}
function editorTime(time) {
  const step=60/(Number(els.tempoInput.value)||84)/4;
  return Math.max(0,Math.min(600,editorElement('noteTimeSnap').checked?Math.round(time/step)*step:time));
}
function renderPitchHandles(geometry) {
  melodyEditor.geometry=geometry;
  const layer=editorElement('noteHandles'), available=pitchEditingAvailable();
  layer.hidden=!available; editorElement('pitchEditor').hidden=!available;
  if(!available)return;
  const {timeToX,midiToY,visibleDuration}=geometry;
  MeldWorkspaceUI.controls.renderPitchNodes(layer,state.notes.map((note,index)=>({
    x1:timeToX(note.start),x2:timeToX(Math.min(visibleDuration,note.start+note.duration)),
    y:midiToY(editorDisplayMidi(note)),hidden:note.start>visibleDuration,selected:index===melodyEditor.selected,name:pitchLabel(note.midi),
  })));
  els.canvasEmpty.classList.toggle('hidden',state.notes.length>0 || melodyEditor.blank);
  syncPitchEditorControls();
}
let renderStudioInspector;
function syncPitchEditorControls() {
  if(!renderStudioInspector)return;
  const selected=melodyEditor.selected,note=state.notes[selected];
  renderStudioInspector({
    selected,label:note?`音符 ${selected+1} / ${state.notes.length} · ${pitchLabel(note.midi)}`:'拖动音符移动，可与其他音符重叠',
    notes:state.notes.map((item,i)=>({value:i,label:`${i+1} · ${pitchLabel(item.midi)} · ${item.start.toFixed(2)}s`})),
    pitches:Array.from({length:73},(_,i)=>i+24).filter(midi=>isEditorScaleMidi(midi)||midi===note?.midi)
      .map(midi=>({value:midi,label:pitchLabel(midi)+(isEditorScaleMidi(midi)?'':'（原音·调外）')})),
    midi:note?.midi,start:note?.start,duration:note?.duration,tonic:state.key?.tonic??0,mode:state.key?.mode||'major',
    snapping:melodyEditor.scaleSnap,drawing:melodyEditor.mode==='add',
    canUndo:studioNoteEdits.history.canUndo,canRedo:studioNoteEdits.history.canRedo,
  });
  editorElement('noteHandles').classList.toggle('drawing',melodyEditor.mode==='add');
}
function updatePitchEditUI(status='音符已修改 · 待保存') {
  if(state.key) updateAnalysisUI(state.key,state.notes,state.duration);
  else resetAnalysis();
  const label=state.key?getKeyLabel(state.key,usesFlatSpelling(state.key)):'未指定调性';
  els.playSubLabel.textContent=state.notes.length?`${label} · 点击播放`:'点击画布或添加音符';
  if(!state.notes.length) { els.noteCount.textContent='0'; els.rangeStat.textContent='—'; }
  els.canvasEmpty.classList.add('hidden'); melodyEditor.blank=true;
  els.stageStateText.textContent='旋律已编辑'; els.stageDetail.textContent=`${state.notes.length} 个音符 · ${formatTime(state.duration)}`;
  els.analysisStatus.textContent=status; els.analysisStatus.classList.add('ready');
  els.playBtn.disabled=!state.notes.length; renderRecognitionControls(); syncStudioActionState(); drawVisualizer(0);
}
function selectEditorNote(index) { melodyEditor.selected=index; drawVisualizer(0); }
function ensureEditorKey() {
  state.key ||= {tonic:0,mode:'major',confidence:.5,score:0,related:{tonic:9,mode:'minor'}};
  state.sourceName ||= '手写旋律'; state.sourceType ||= 'manual';
}
function addEditorNote(start=null,midi=null) {
  if(!pitchEditingAvailable())return;
  stopMelodyPlayback(); ensureEditorKey();
  const before=editorSnapshot(),selected=state.notes[melodyEditor.selected];
  const beat=60/(Number(els.tempoInput.value)||84);
  const note={midi:clampEditorPitch(midi??selected?.midi??60),start:editorTime(start??(selected?selected.start+selected.duration:0)),duration:Math.round(beat*1000)/1000,confidence:1,manualEdited:true};
  state.notes.push(note); melodyEditor.selected=state.notes.length-1;
  commitEditorChange(before);
}
function deleteEditorNote() {
  if(!pitchEditingAvailable() || melodyEditor.selected<0 || melodyEditor.drag)return;
  stopMelodyPlayback();const before=editorSnapshot();
  state.notes.splice(melodyEditor.selected,1); melodyEditor.selected=Math.min(melodyEditor.selected,state.notes.length-1);
  commitEditorChange(before);
}
function changeEditorField(id,final=false) {
  const note=state.notes[melodyEditor.selected]; if(!note || !pitchEditingAvailable())return;
  const input=editorElement(id);
  if(input.value==='')return;
  const value=Number(input.value); if(!Number.isFinite(value))return;
  melodyEditor.fieldDraft ||= {id,before:editorSnapshot()};
  stopMelodyPlayback(); const before=melodyEditor.fieldDraft.before;
  if(id==='notePitch')applyEditorPitch(note,clampEditorPitch(value));
  if(id==='noteStart')note.start=Math.round(Math.max(0,Math.min(600,value))*1000)/1000;
  if(id==='noteDuration')note.duration=Math.round(Math.max(.01,Math.min(60,value))*1000)/1000;
  note.manualEdited=true;
  if(final){melodyEditor.fieldDraft=null;commitEditorChange(before);}else updatePitchEditUI();
}
function stepEditorPitch(direction,chromatic=false,octave=false) {
  const note=state.notes[melodyEditor.selected];if(!note || !pitchEditingAvailable())return;
  stopMelodyPlayback();const before=editorSnapshot();
  let midi=Math.max(24,Math.min(96,note.midi+direction*(octave?12:1)));
  if(!chromatic && !octave)while(midi>24 && midi<96 && !isEditorScaleMidi(midi))midi+=direction;
  applyEditorPitch(note,clampEditorPitch(midi,chromatic||octave,direction));commitEditorChange(before);
}
function undoEditorPitch(redo=false) {
  if(!pitchEditingAvailable() || melodyEditor.drag)return;
  const snapshot=studioNoteEdits.history.step(redo,editorSnapshot);if(!snapshot)return;
  stopMelodyPlayback();restoreEditorSnapshot(snapshot);updatePitchEditUI();
}
function beginPitchDrag(event,index,action='move') {
  if(event.button!==0 || !pitchEditingAvailable() || melodyEditor.drag)return;
  event.preventDefault();stopMelodyPlayback();stopArrangementPlayback();selectEditorNote(index);
  const target=event.currentTarget,note=state.notes[index];
  melodyEditor.drag=studioNoteEdits.beginDrag(event,target,note,melodyEditor.geometry,action,editorSnapshot());
  if(target===els.melodyCanvas)target.focus({preventScroll:true});
  else editorElement('noteHandles').querySelector('[data-note-index="'+index+'"][data-edit-action="'+action+'"]')?.focus({preventScroll:true});
  editorElement('noteHandles').classList.add('dragging');
}
function movePitchDrag(event) {
  const drag=melodyEditor.drag;if(!drag || event.pointerId!==drag.pointerId)return;
  studioNoteEdits.moveDrag(drag,event.clientX,event.clientY,editorTime,
    (midi,direction)=>clampEditorPitch(midi,false,direction));
  drawVisualizer(0);
}
function endPitchDrag(event,cancelled=false) {
  const drag=melodyEditor.drag;if(!drag || (event && event.pointerId!==drag.pointerId))return;
  melodyEditor.drag=null;editorElement('noteHandles').classList.remove('dragging');
  studioNoteEdits.finishDrag(drag,cancelled,restoreEditorSnapshot,commitEditorChange);
  drawVisualizer(0);
}
function editorPoint(event) {
  const rect=els.melodyCanvas.getBoundingClientRect(),g=melodyEditor.geometry;
  return {start:Math.max(0,(event.clientX-rect.left-g.pad.left)/g.plotWidth*g.visibleDuration),midi:g.lowMidi+(1-(event.clientY-rect.top-g.pad.top)/g.plotHeight)*(g.highMidi-g.lowMidi)};
}
function setupPitchEditor() {
  const layer=editorElement('noteHandles');
  function changeKey() {
    if(!pitchEditingAvailable()||melodyEditor.drag)return;
    syncPitchEditorSource();
    const base=MeldPianoRollCore.key({tonic:editorElement('editorKeyTonic').value,mode:editorElement('editorKeyMode').value});
    if(state.key?.tonic===base.tonic&&state.key.mode===base.mode)return;
    stopMelodyPlayback();
    const before=editorSnapshot();
    ensureEditorKey();
    const major=base.mode==='major';
    state.key={...base,manual:true,confidence:0,score:0,
      related:{tonic:(base.tonic+(major?9:3))%12,mode:major?'minor':'major'}};
    commitEditorChange(before,'调性已手动设置 · 待保存');
  }
  renderStudioInspector=MeldWorkspaceUI.mountStudioInspector(editorElement('studioInspectorHost'),{
    select:selectEditorNote,key:changeKey,add:()=>addEditorNote(),remove:deleteEditorNote,step:stepEditorPitch,undo:undoEditorPitch,
    field:(id,final)=>{
      if(final&&id!=='notePitch'&&melodyEditor.fieldDraft?.id!==id)return;
      changeEditorField(id,final);
    },
    draw:()=>{melodyEditor.mode=melodyEditor.mode==='add'?'move':'add';melodyEditor.blank=true;drawVisualizer(0);},
    snap:active=>{
      melodyEditor.scaleSnap=active;
      showToast(active?'拖动后落在当前调式内；时间默认连续调整':'已明确切换为十二平均律半音编辑');
      drawVisualizer(0);
    },
  });
  syncPitchEditorSource();
  syncPitchEditorControls();
  window.addEventListener('blur',()=>endPitchDrag(null,true));
  layer.addEventListener('pointerdown',event=>{
    const handle=event.target.closest('[data-note-index]');
    if(handle)beginPitchDrag(event,Number(handle.dataset.noteIndex),handle.dataset.editAction);
  });
  layer.addEventListener('focusin',event=>{
    const handle=event.target.closest('[data-note-index]');if(handle && !melodyEditor.drag)selectEditorNote(Number(handle.dataset.noteIndex));
  });
  layer.addEventListener('click',event=>{
    const handle=event.target.closest('[data-note-index]');if(handle)selectEditorNote(Number(handle.dataset.noteIndex));
  });
  els.melodyCanvas.addEventListener('pointerdown',event=>{
    if(!pitchEditingAvailable() || event.button!==0)return;
    const g=melodyEditor.geometry;if(!g)return;
    if(melodyEditor.mode==='add') {const p=editorPoint(event);addEditorNote(p.start,p.midi);return;}
    const rect=els.melodyCanvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
    const candidates=state.notes.map((note,index)=>({note,index})).filter(({note})=>x>=g.timeToX(note.start)-3 && x<=g.timeToX(note.start+note.duration)+3 && Math.abs(y-g.midiToY(editorDisplayMidi(note)))<=10);
    const hit=candidates.find(hit=>hit.index===melodyEditor.selected)||candidates[candidates.length-1];
    if(hit)beginPitchDrag(event,hit.index,'move');
  });
  els.melodyCanvas.addEventListener('dblclick',event=>{if(melodyEditor.mode==='add')return;const p=editorPoint(event);addEditorNote(p.start,p.midi);});
  for(const target of [layer,els.melodyCanvas]) {
    target.addEventListener('pointermove',movePitchDrag);
    target.addEventListener('pointerup',event=>endPitchDrag(event));
    target.addEventListener('pointercancel',event=>endPitchDrag(event,true));
    target.addEventListener('lostpointercapture',event=>endPitchDrag(event,true));
  }
  editorElement('startBlankBtn').addEventListener('click',()=>addEditorNote());
  document.addEventListener('keydown',event=>{
    if(state.currentView!=='studio' || !pitchEditingAvailable() || event.target.closest('input,textarea,select,[contenteditable=true]') || document.querySelector('dialog[open]'))return;
    if(event.key==='Escape' && melodyEditor.drag){event.preventDefault();endPitchDrag(null,true);}
    else if((event.ctrlKey||event.metaKey)&&String(event.key||'').toLowerCase()==='z'){event.preventDefault();undoEditorPitch(event.shiftKey);}
    else if(['Delete','Backspace'].includes(event.key)){event.preventDefault();deleteEditorNote();}
    else if((event.key==='ArrowUp'||event.key==='ArrowDown')&&melodyEditor.selected>=0&&!melodyEditor.drag){event.preventDefault();stepEditorPitch(event.key==='ArrowUp'?1:-1,event.altKey,event.shiftKey);}
    else if((event.key==='ArrowLeft'||event.key==='ArrowRight')&&melodyEditor.selected>=0&&!melodyEditor.drag){
      event.preventDefault();stopMelodyPlayback();const before=editorSnapshot(),note=state.notes[melodyEditor.selected];
      const delta=(event.key==='ArrowRight'?1:-1)*60/(Number(els.tempoInput.value)||84)/4;
      if(event.shiftKey)note.duration=Math.max(.01,Math.round((note.duration+delta)*1000)/1000);else note.start=Math.max(0,Math.round((note.start+delta)*1000)/1000);
      note.manualEdited=true;commitEditorChange(before);
    }
  });
}
