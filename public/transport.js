let arrangementTransport;

function getArrangementTransport() {
  if (!arrangementTransport) {
    arrangementTransport = MeldArrangementTransport.createArrangementTransport({
      state: arrangement,
      line: els.arrangementPlayhead,
      ruler: els.arrangementRuler,
      handle: document.getElementById('arrangementSeekHandle'),
      onView:MeldWorkspaceUI.setArrangementSurface,
      isRecording: () => performanceInput.recording,
      formatTime: position => formatTime(position, true),
      notifyRecording: () => showToast('先停止当前录制，再移动播放位置'),
      stop: () => stopArrangementPlayback(false),
      play: playArrangement,
      updatePosition: updateArrangementPlayhead,
    });
  }
  return arrangementTransport;
}

function updateArrangementSeekUI() {
  getArrangementTransport().render();
}

function seekArrangementTo(time, resume) {
  return getArrangementTransport().seek(time, resume);
}

function setupArrangementSeeking() {
  MeldWorkspaceUI.setArrangementSurface({attachTransport:()=>getArrangementTransport().start()});
}
