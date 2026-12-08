// Connect the typed roll to the existing arrangement, instrument and persistence services.
(function(root){
 const controller = MeldArrangementRollRuntime.createArrangementRoll({
  inline: document.getElementById('inlineRollHost'),
  trackControls: document.getElementById('inlineRollTrackControls'),
  empty: document.getElementById('inlineRollEmpty'),
  tracks: () => arrangement.tracks,
  selected: () => selectedArrangementTrack() || selectedPerformanceTrack(),
  select: selectArrangementTrack,
  showingArrangement: () => state.currentView === 'arrangement',
  locked: () => Boolean(performanceInput.recording || performanceInput.preparing),
  mount: MeldPianoRoll.mount,
  getKey: track => track.noteEditKey || arrangement.templateMeta?.key ||
   (arrangement.templateMeta?.id === 'midnight-groove-original' ? {tonic:11,mode:'minor'} : state.key) ||
   {tonic:0,mode:'major'},
  setKey(track,key) {
   track.noteEditKey = key;
   persistArrangement();
   renderPerformanceKeyboard();
  },
  getBpm: () => arrangement.baseBpm,
  getPlayhead: () => arrangement.playhead,
  getPads(track) {
   const kit = drumKitFromTrack(track);
   return kit ? (root.MeldSourceInstruments?.drumPads?.(kit) || drumPadsForKit(kit)) : null;
  },
  usesDx7: track => Boolean(root.MeldDx7?.has(track.instrumentBase || track.instrument)),
  onBegin() {
   stopArrangementPlayback(false);
   stopLabPlayback();
  },
  onChange() {
   calculateArrangementDuration();
   persistArrangement();
   renderArrangement();
  },
  play(start) {
   if(arrangement.isPlaying || arrangement.loadingAudio) stopArrangementPlayback(false);
   else playArrangement(start);
  },
  stop: () => stopArrangementPlayback(),
  async audition(track,midi,stillCurrent) {
   try {
    const context = getAudioContext();
    const definition = getInstrumentDefinition(track.instrument);
    const base = track.instrumentBase || definition.baseInstrument || definition.id;
    await prepareSampledInstrument(base,context);
    if(!stillCurrent()) return;
    const params = {...LAB_DEFAULTS[base],...(track.instrumentPatch || definition.params || {})};
    schedulePatchVoice(base,midi,context.currentTime+.01,.26,params,context.destination,.65);
   } catch(error) {
    if(stillCurrent()) showToast(error.message);
   }
  },
  demo: {
   owns: id => Boolean(root.MeldNightPocket?.hasAsset(id)),
   hasPhrasingUpgrade: () => Boolean(root.MeldNightPocket?.canUpgradePhrasing()),
   load: id => root.MeldNightPocket?.loadEditable(id),
  },
 });
 root.MeldArrangementRoll = controller;
 import('./workspace-toolbar.mjs').then(({createArrangementRollHeader}) =>
  controller.connectHeader(createArrangementRollHeader)
 ).catch(error => console.error('钢琴卷帘工具栏加载失败',error));
})(globalThis);
