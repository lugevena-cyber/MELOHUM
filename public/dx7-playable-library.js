(function(){
 if(typeof document==='undefined')return;
 window.MeldDx7Library={stop};
 let preview=[],previewToken=0;
 function stop(){previewToken++;preview.forEach(n=>n.stop?.());preview=[];}
 async function audition(id,report){globalThis.MeldSoundLibrary?.stop();globalThis.MeldSourceInstruments?.stopPreview();globalThis.MeldAfterglowDrive?.pausePreview();stop();stopLabPlayback();stopArrangementPlayback(false);const token=previewToken,c=getAudioContext();report('正在准备 DX7 发声引擎…');try{await MeldDx7.prepare(id,c);if(token!==previewToken)return;for(const [i,midi]of [60,64,67].entries())preview.push(...MeldDx7.schedule(id,midi,c.currentTime+.04+i*.18,.6,LAB_DEFAULTS[id],c.destination,.75));report('正在演奏 '+getInstrumentDefinition(id).name+' · 原厂 FM 参数发声');}catch(error){if(token===previewToken)report(error.message);}}
 function laboratory(id){
  stop();
  loadLabInstrument(id);
  labFilter.value=getInstrumentDefinition(id).bank;
  labSearch.value='';
  renderLabVoices();
  switchView('lab');
 }
 function addTrack(id){if(performanceInput.recording||performanceInput.preparing){showToast('请先停止录制');return;}stop();const track=createArrangementTrack(id,getInstrumentDefinition(id).name,[]);arrangement.tracks.push(track);performanceInput.trackId=track.id;persistArrangement();renderArrangement();switchView('arrangement');MeldDx7.prepare(id,getAudioContext()).catch(error=>showToast(error.message));showToast('DX7 音轨已加入，可用编曲键盘弹奏和录制');}
 const host=document.getElementById('dx7LibraryHost');if(!host)return;
 const names=[...new Set(DX7_FACTORY_VOICES.map(voice=>voice.bank))];
 MeldWorkspaceUI.mountDx7Library(host,{
  voices:DX7_FACTORY_VOICES,audition,stop,studio:id=>useLibraryInstrument(id,'studio'),lab:laboratory,addTrack,
 });
 const drawer=document.getElementById('labDx7Drawer');
 const labFilter=document.getElementById('dx7LabBank');
 const labSearch=document.getElementById('dx7LabSearch');
 const labVoices=document.getElementById('dx7LabVoices');
 const labCount=document.getElementById('dx7LabCount');
 labFilter.replaceChildren(...names.map(name=>new Option(name,name)),new Option('全部原厂库',''));
 labFilter.value=getInstrumentDefinition(labState.instrument).bank||names[0];
 function renderLabVoices(){
  const query=labSearch.value.trim().toLowerCase().replace(/\s+/g,' ');
  const selectedBank=labFilter.value;
  const matches=DX7_FACTORY_VOICES.filter(voice=>
   (!selectedBank||voice.bank===selectedBank)&&voice.name.toLowerCase().replace(/\s+/g,' ').includes(query));
  labCount.textContent=matches.length?matches.length+' 个音色':'没有匹配的音色';
  MeldWorkspaceUI.controls.renderDx7LabVoices(labVoices,
   matches.map(voice=>({...voice,label:labInstrumentLabel({...voice,dx7:true})})),labState.instrument);
  labVoices.scrollTop=0;
 }
 labFilter.addEventListener('change',renderLabVoices);
 labSearch.addEventListener('input',renderLabVoices);
 labVoices.addEventListener('click',event=>{
  const button=event.target.closest('[data-lab-instrument]');
  if(button)loadLabInstrument(button.dataset.labInstrument);
 });
 renderLabVoices();
 drawer.hidden=false;
 const use=document.createElement('button');use.type='button';use.id='labUseInArrangement';use.className='primary-button';use.textContent='＋ 将当前音色加入编曲';document.querySelector('.lab-transport').append(use);
 use.addEventListener('click',()=>{if(performanceInput.recording||performanceInput.preparing){showToast('请先停止录制');return;}const track=createArrangementTrack(labState.instrument,labState.presetName,[]);track.instrumentBase=labState.instrument;track.instrumentPatch={...labState.params};arrangement.tracks.push(track);performanceInput.trackId=track.id;persistArrangement();renderArrangement();switchView('arrangement');showToast('已将当前音色与调整参数加入新音轨');});
 window.addEventListener('beforeunload',stop);
})();
