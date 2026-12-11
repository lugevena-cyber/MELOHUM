(function(){
 if(typeof document==='undefined')return;
 window.MeldDx7Library={stop};
 let preview=[],previewToken=0;
 function stop(){previewToken++;preview.forEach(n=>n.stop?.());preview=[];}
 async function audition(id,report){globalThis.MeldSoundLibrary?.stop();globalThis.MeldSourceInstruments?.stopPreview();globalThis.MeldAfterglowDrive?.pausePreview();stop();stopLabPlayback();stopArrangementPlayback(false);const token=previewToken,c=getAudioContext();report('正在准备 DX7 发声引擎…');try{await MeldDx7.prepare(id,c);if(token!==previewToken)return;for(const [i,midi]of [60,64,67].entries())preview.push(...MeldDx7.schedule(id,midi,c.currentTime+.04+i*.18,.6,LAB_DEFAULTS[id],c.destination,.75));report('正在演奏 '+getInstrumentDefinition(id).name+' · 原厂 FM 参数发声');}catch(error){if(token===previewToken)report(error.message);}}
 const laboratory=id=>{stop();useLibraryInstrument(id,'lab');};
 function addTrack(id){if(performanceInput.recording||performanceInput.preparing){showToast('请先停止录制');return;}stop();const track=createArrangementTrack(id,getInstrumentDefinition(id).name,[]);arrangement.tracks.push(track);performanceInput.trackId=track.id;persistArrangement();renderArrangement();switchView('arrangement');MeldDx7.prepare(id,getAudioContext()).catch(error=>showToast(error.message));showToast('DX7 音轨已加入，可用编曲键盘弹奏和录制');}
 const host=document.getElementById('dx7LibraryHost');if(!host)return;
 MeldWorkspaceUI.mountDx7Library(host,{
  voices:DX7_FACTORY_VOICES,audition,stop,studio:id=>useLibraryInstrument(id,'studio'),lab:laboratory,addTrack,
 });
 const control=id=>document.getElementById(id);
 MeldWorkspaceUI.controls.mountDx7LabControls({bank:control("dx7LabBankHost"),search:control("dx7LabSearchHost"),
  add:control("labUseInArrangementHost"),voices:control("dx7LabVoices"),count:control("dx7LabCount")},
  DX7_FACTORY_VOICES.map(voice=>({...voice,label:labInstrumentLabel({...voice,dx7:true})})),loadLabInstrument,useLabPatch);
 function useLabPatch(){if(performanceInput.recording||performanceInput.preparing){showToast('请先停止录制');return;}const track=createArrangementTrack(labState.instrument,labState.presetName,[]);track.instrumentBase=labState.instrument;track.instrumentPatch={...labState.params};arrangement.tracks.push(track);performanceInput.trackId=track.id;persistArrangement();renderArrangement();switchView('arrangement');showToast('已将当前音色与调整参数加入新音轨');}
 MeldWorkspaceUI.setLabControls({dx7Ready:true});
 window.addEventListener('beforeunload',stop);
})();
