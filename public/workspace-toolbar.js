(() => {
  const bar = document.getElementById('workspaceToolbar');
  const nav = document.querySelector('.main-nav');
  if (!bar || !nav) return;

  // Reuse each page's original actions so keyboard focus, guards and project state stay shared.
  const layouts = {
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
        '文件': ['#scoreOpen','#scoreXmlExport','#scorePrint','#scoreMidi','#scoreImport'],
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
  const labels = {
    labArpBtn:'试听琶音',labKeyboard:'演奏键盘',labUseInArrangement:'加入编曲',labInstrumentSearch:'搜索音色',
    myPatchGrid:'我的音色', labRecordingTitle:'即兴录音',projectSearch:'搜索作品',
    inlineRollHost:'钢琴卷帘',trackChannelDetails:'音轨通道 / EQ',scoreCreditFonts:'标题与署名字体',
    scoreKeyboardPanel:'钢琴键盘',scoreOriginalPanel:'原始乐谱',scoreAudioImport:'音频识别设置',scoreEdit:'纠正音高',
    soundLibrarySearch:'搜索采样',soundSampleList:'浏览采样',dx7LibraryHost:'Yamaha DX7 原厂音色',hongKongLibraryHost:'Hong Kong 原曲采样',
  };
  let commands = [];
  let activeView;
  let pending = false;
  const currentPage = () => nav.querySelector('[aria-current="page"],.active');
  const label = target => labels[target.id] || target.getAttribute('aria-label') ||
    (target.matches('.sound-packs') ? '更多完整音色包' : target.textContent.trim().replace(/\s+/g,' '));
  const unavailable = target => !target.isConnected || Boolean(target.closest('[hidden]'));

  function refresh() {
    pending = false;
    for (const {target,button} of commands) {
      button.hidden = unavailable(target);
      button.disabled = target.matches(':disabled,[aria-disabled="true"]');
      const text = label(target);
      if (button.textContent !== text) button.textContent = text;
      const pressed = target.getAttribute('aria-pressed') ?? target.getAttribute('aria-expanded');
      if (pressed === null) button.removeAttribute('aria-pressed');
      else button.setAttribute('aria-pressed',pressed);
    }
    for (const menu of bar.querySelectorAll('details')) {
      menu.hidden = !menu.querySelector('button:not([hidden])');
      if (menu.hidden) menu.open = false;
    }
  }

  function scheduleRefresh() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(refresh);
  }

  function reveal(target) {
    for (let parent=target; parent; parent=parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true;
    }
    const focus = target.matches('input,select,textarea') ? target : target.querySelector(':scope > summary');
    target.scrollIntoView({block:'start'});
    focus?.focus({preventScroll:true});
  }

  function createCommand(selector) {
    const target = document.querySelector(selector);
    if (!target) return null;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.command = selector;
    button.addEventListener('click',()=>{
      if (unavailable(target) || target.matches(':disabled,[aria-disabled="true"]')) return;
      const menu = button.closest('details');
      if (menu) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
      if (target.matches('button,a[href]')) target.click();
      else reveal(target);
      const panel = target.dataset.timelinePanel && document.getElementById(target.dataset.timelinePanel);
      if (panel?.open) reveal(panel);
      scheduleRefresh();
    });
    commands.push({target,button});
    return button;
  }

  const sources = new MutationObserver(scheduleRefresh);
  function render() {
    const view = currentPage()?.dataset.view;
    if (activeView===view) return;
    activeView = view;
    const layout = layouts[view];
    commands = [];
    sources.disconnect();
    bar.replaceChildren();
    bar.hidden = !layout;
    if (!layout) return;
    const quick = document.createElement('div');
    quick.className = 'workspace-quick-actions';
    quick.append(...layout.quick.map(createCommand).filter(Boolean));
    const menus = document.createElement('div');
    menus.className = 'workspace-tool-menus';
    for (const [name,selectors] of Object.entries(layout.groups)) {
      const menu = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = name;
      const list = document.createElement('div');
      list.className = 'workspace-tool-list';
      list.append(...selectors.map(createCommand).filter(Boolean));
      menu.append(summary,list);
      menus.append(menu);
      menu.addEventListener('toggle',()=>{
        if (menu.open) for (const other of menus.children) if (other!==menu) other.open=false;
      });
    }
    bar.append(quick,menus);
    for (const {target} of commands) {
      if (target.matches('button,a')) sources.observe(target,{subtree:true,childList:true,characterData:true});
    }
    refresh();
  }

  new MutationObserver(render).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current','class']});
  new MutationObserver(scheduleRefresh).observe(document.querySelector('main'),{
    subtree:true,attributes:true,attributeFilter:['hidden','disabled','aria-disabled','aria-pressed','aria-expanded','aria-label','open'],
  });
  function dismiss(restoreFocus = false) {
    const menu = bar.querySelector('details[open]');
    if (!menu) return false;
    menu.open = false;
    if (restoreFocus) menu.querySelector('summary').focus();
    return true;
  }
  document.addEventListener('pointerdown',event=>{if (!bar.contains(event.target)) dismiss();});
  bar.addEventListener('keydown',event=>{
    if (event.key==='Escape' && dismiss(true)) {
      event.preventDefault();
      event.stopPropagation();
    }
  });
  new ResizeObserver(()=>{
    document.documentElement.style.setProperty('--workspace-header-height',bar.closest('header').offsetHeight+'px');
  }).observe(bar.closest('header'));
  render();
})();
