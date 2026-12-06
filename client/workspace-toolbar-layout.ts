type ToolbarLayout = {
  quick: string[];
  groups: Record<string, string[]>;
};

export const layouts: Record<string, ToolbarLayout> = {
  studio: {
    quick: ['#recordBtn','#playBtn','#metronomeBtn','#uploadBtn'],
    groups: {
      '旋律': ['#startBlankBtn','#demoBtn','#pitchViewBtn','#waveViewBtn','#pitchAddBtn','#pitchDrawBtn','#pitchDeleteBtn','#pitchUndoBtn','#pitchRedoBtn'],
      '声音': ['#studioOpenInstruments','#sourcePlayBtn','#saveMaterialBtn','#downloadStudioAudio','#studioOpenLibraryBtn','#studioSongTranscription'],
      '创作工具': ['#studioOpenAssistant','#keySummary','#scaleSnapBtn','#loopBtn'],
    },
  },
  works: {
    quick: ['#worksNewBtn','#worksSaveBtn'],
    groups: {'查找作品': ['#projectSearch','[data-project-filter=all]','[data-project-filter=major]','[data-project-filter=minor]']},
  },
  lab: {
    quick: ['#labArpBtn','#labRecordButton','#labSavePresetBtn','#labUseInArrangement'],
    groups: {
      '演奏': ['#labKeyboard','#labView [data-midi-connect]','#labChordPlay','#labResetBtn'],
      '音色与录音': ['#labInstrumentSearch','#myPatchGrid','#labRecordingTitle','#labSaveRecording','#labDownloadRecording','#labDownloadMidi'],
    },
  },
  arrangement: {
    quick: ['#arrangeReturnStart','#arrangePlayBtn','#arrangeMetronomeBtn','#arrangeRecordBtn','#addTrackBtn','#arrangeSaveBtn'],
    groups: {
      '音轨': ['#aiTrackSelectTool','#addEmptyTrack','#removeTracks','#clearAllArrangementTracks','#trackLayoutUndo','#trackLayoutRedo','#inlineRollHost','#inlineRollExpand'],
      '音频与素材': ['[data-timeline-panel=transcriptionPanel]','[data-timeline-panel=stemPanel]','[data-timeline-panel=materialLibraryDetails]','#trackChannelDetails','#arrangementExportTopBtn'],
      '编曲工具': ['#arrangeOpenAssistant','#arrangeAutoFillBtn','#arrangeBrowseDemo','#arrangementLoopBtn','#arrangementBarLoopBtn'],
    },
  },
  score: {
    quick: ['#scoreWrite','#scorePlay','#scoreStop','#scoreMetronome','#scoreOpenAudio'],
    groups: {
      '文件': ['#scoreOpen','#scoreUndoFile','#scoreXmlExport','#scorePrint','#scoreMidi','#scoreImport'],
      '写谱': ['#scoreStaffFormat','#scoreNumberedFormat','#scoreWritingRecord','#scoreWritingRest','#scoreWritingUndo','#scoreWritingClear','#scoreCreditFonts','#scoreKeyboardPanel'],
      '识谱': ['#scoreOriginalPanel','#scoreRecognize','#scoreAudioImport','#scoreEdit'],
    },
  },
  sounds: {
    quick: ['#soundLibrarySearch','#soundSampleList'],
    groups: {
      '乐器分类': ['[data-sound-filter=all]','[data-sound-filter=keys]','[data-sound-filter=guitar]','[data-sound-filter=bass]','[data-sound-filter=drums]','[data-sound-filter=ambient]','#soundLibraryReset'],
      '采样资源': ['.sound-packs','#dx7LibraryHost','#hongKongLibraryHost'],
    },
  },
};
export const labels: Readonly<Record<string, string>> = {
  labArpBtn:'试听琶音',labKeyboard:'演奏键盘',labUseInArrangement:'加入编曲',labInstrumentSearch:'搜索音色',
  myPatchGrid:'我的音色', labRecordingTitle:'即兴录音',projectSearch:'搜索作品',
  inlineRollHost:'钢琴卷帘',trackChannelDetails:'音轨通道 / EQ',scoreCreditFonts:'标题与署名字体',
  scoreKeyboardPanel:'钢琴键盘',scoreOriginalPanel:'原始乐谱',scoreAudioImport:'音频识别设置',scoreEdit:'纠正音高',
  soundLibrarySearch:'搜索采样',soundSampleList:'浏览采样',dx7LibraryHost:'Yamaha DX7 原厂音色',hongKongLibraryHost:'Hong Kong 原曲采样',
};
