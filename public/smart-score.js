(() => {
  const el = id => document.getElementById(id);
  const fileInput = el('scoreFile');
  if (!fileInput) return;
  const audioInput = el('scoreAudioFile');
  const viewport = el('scoreViewport');
  const canvas = el('scoreCanvas');
  const image = el('scoreImage');
  const xmlPreview = el('scoreXml');
  const originalAudio = el('scoreOriginalAudio');
  let audioRecognition;
  const download = el('scoreDownload');
  const pdfRoot = './score-pdf/';
  const maxBytes = 25 * 1024 * 1024;
  const xmlPreviewLimit = 36_000;
  const formats = {png:'image', jpg:'image', jpeg:'image', pdf:'pdf', xml:'xml', musicxml:'xml', mid:'midi', midi:'midi', mp3:'audio', wav:'audio', m4a:'audio'};
  let source = null;
  let loadId = 0;
  let drawingId = 0;
  let renderTask;
  let pageNumber = 1;
  let zoom = 1;
  let lastWidth = 0;

  const notation = el('scoreNotation');
  const playButton = el('scorePlay');
  const rate = () => Number(el('scoreRate').value);
  const transpose = () => Math.max(-12, Math.min(12, Math.trunc(Number(el('scoreTranspose').value) || 0)));
  let scoreModule;
  let notationModule;
  let digitalName = '';
  let renderer;
  let score;
  let scoreDocument;
  let notationId = 0;
  let transportId = 0;
  let playback;
  let scoreWarnings = '';
  let preparing = false;
  let position = 0;
  let previewTempo;
  let notationZoom = 1;
  const digitalUndo = [];
  const digitalRedo = [];
  const readDigitalSnapshot = () => ({
    raw:scoreDocument && new XMLSerializer().serializeToString(scoreDocument),
    name:digitalName, bpm:el('scoreTempo').value, previewTempo
  });

  function updateDigitalHistory() {
    el('scoreNotationUndo').hidden = el('scoreNotationRedo').hidden = writing;
    el('scoreNotationUndo').disabled = !digitalUndo.length;
    el('scoreNotationRedo').disabled = !digitalRedo.length;
    el('scoreNotationTools').hidden = !(scoreDocument || digitalUndo.length || digitalRedo.length);
  }

  function rememberDigitalEdit(previous) {
    digitalUndo.push(previous);
    if (digitalUndo.length > 20) digitalUndo.shift();
    digitalRedo.length = 0;
    updateDigitalHistory();
  }

  for (const [id, from, to] of [
    ['scoreNotationUndo',digitalUndo,digitalRedo], ['scoreNotationRedo',digitalRedo,digitalUndo]
  ]) el(id).addEventListener('click',async () => {
    if (!from.length || writing) return;
    const previous = from.pop();
    to.push(readDigitalSnapshot());
    await showDigital(previous.raw,previous.name,previous.bpm,null,false,{
      previewTempo:previous.previewTempo,preserveHistory:true
    });
  });

  const editPart = el('scoreEditPart');
  const editMeasure = el('scoreEditMeasure');
  const editNote = el('scoreEditNote');
  const editPitch = el('scoreEditPitch');
  const editStatus = el('scoreEditStatus');
  const pitchElement = (pitch, name) => Array.from(pitch.children).find(element => element.localName === name);
  const writtenPitch = pitch => {
    const alter = Number(pitchElement(pitch, 'alter')?.textContent || 0);
    const sign = alter < 0 ? 'b'.repeat(-alter) : '#'.repeat(alter);
    return pitchElement(pitch, 'step').textContent.trim() + sign + pitchElement(pitch, 'octave').textContent.trim();
  };
  const partNotes = () => score.tracks[Number(editPart.value)]?.notes || [];
  const selectedNote = () => partNotes()[Number(editNote.value)];
  const updatePitchInput = () => {
    const note = selectedNote();
    editPitch.value = note ? writtenPitch(note.pitches[0]) : '';
    el('scoreEditAudition').disabled = !note;
    el('scoreEditApply').disabled = !note;
  };

  function updateNoteChoices() {
    editNote.replaceChildren(...partNotes().flatMap((note, index) => note.measure === editMeasure.value
      ? [new Option((index + 1) + ' · ' + writtenPitch(note.pitches[0]), String(index))]
      : []));
    updatePitchInput();
  }

  function updateMeasureChoices() {
    const measures = [...new Set(partNotes().map(note => note.measure))];
    editMeasure.replaceChildren(...measures.map(measure => new Option(measure, measure)));
    updateNoteChoices();
  }

  function updateEditor() {
    el('scoreEdit').hidden = !score.tracks.some(part => part.notes.length);
    editPart.replaceChildren(...score.tracks.flatMap((part, index) =>
      part.notes.length ? [new Option(part.name, String(index))] : []));
    updateMeasureChoices();
  }

  editPart.addEventListener('change', updateMeasureChoices);
  editMeasure.addEventListener('change', updateNoteChoices);
  editNote.addEventListener('change', updatePitchInput);
  el('scoreEditAudition').addEventListener('click', async () => {
    const note = selectedNote();
    if (!note) return;
    const documentAtStart = scoreDocument;
    const instrument = el('scoreInstrument').value;
    const midi = note.midi + transpose();
    if (midi < 0 || midi > 127) { editStatus.textContent = '移调后的音高超出可播放范围。'; return; }
    try {
      const context = getAudioContext();
      await context.resume();
      await prepareSampledInstrument(instrument,context);
      if (documentAtStart !== scoreDocument || el('scoreView').hidden) return;
      schedulePatchVoice(instrument,midi,context.currentTime+.01,.38,LAB_DEFAULTS[instrument],context.destination,.65);
    } catch {
      if (documentAtStart === scoreDocument) editStatus.textContent = '当前音色暂时无法试听。';
    }
  });
  el('scoreEditApply').addEventListener('click', async () => {
    const parts = /^([A-Ga-g])([#♯]{1,2}|[b♭]{1,2})?(-1|[0-9])$/.exec(editPitch.value.trim());
    const note = selectedNote();
    if (!parts || !note) { editStatus.textContent = '请输入音名和八度，例如 F#4 或 Bb3。'; return; }
    const [, step, sign = '', octave] = parts;
    const alter = sign.length * (/^[b♭]/.test(sign) ? -1 : 1);
    const base = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
    const midi = (Number(octave) + 1) * 12 + base[step.toUpperCase()] + alter;
    if (midi < 0 || midi > 127) { editStatus.textContent = '音高超出 MIDI 范围。'; return; }
    const previous = readDigitalSnapshot();
    const keep = [editPart.value, editMeasure.value, editNote.value];
    for (const pitch of note.pitches) {
      const parent = pitch.parentElement;
      const old = pitchElement(pitch, 'alter');
      old?.remove();
      pitchElement(pitch, 'step').textContent = step.toUpperCase();
      pitchElement(pitch, 'octave').textContent = octave;
      if (alter) {
        const accidental = scoreDocument.createElementNS(pitch.namespaceURI, 'alter');
        accidental.textContent = String(alter);
        pitch.insertBefore(accidental, pitchElement(pitch, 'octave'));
      }
      pitchElement(parent, 'accidental')?.remove();
    }
    if (await showDigital(new XMLSerializer().serializeToString(scoreDocument), digitalName, el('scoreTempo').value,
      null,false,{previewTempo,preserveHistory:true})) {
      rememberDigitalEdit(previous);
      editPart.value = keep[0];
      updateMeasureChoices();
      editMeasure.value = keep[1];
      updateNoteChoices();
      editNote.value = keep[2];
      updatePitchInput();
      editStatus.textContent = '音高已应用到数字谱，可下载修订版 MusicXML。';
    }
  });

  function downloadDigital(bytes, extension, type) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([bytes], {type}));
    link.href = url;
    link.download = digitalName.replace(/\.[^.]+$/, '') + extension;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  el('scoreXmlExport').addEventListener('click', () => {
    downloadDigital(new XMLSerializer().serializeToString(scoreDocument), '.musicxml', 'application/vnd.recordare.musicxml+xml');
  });

  const writer = MeldScoreWriter.create();
  const writeButton = el('scoreWrite');
  const titleInput = el('scoreWritingTitle');
  const composerInput = el('scoreWritingComposer');
  const lyricistInput = el('scoreWritingLyricist');
  const expressionInput = el('scoreWritingExpression');
  const authorName = input => input.value.trim().replace(/^(?:作曲|作词)(?:人)?\s*[：:]\s*/,'');
  const keyInput = el('scoreWritingKey');
  const instrumentInput = el('scoreInstrument');
  const writtenKey = () => MeldScoreWriter.keySignatures[Number(keyInput.value)];
  for (const [index,key] of MeldScoreWriter.keySignatures.entries()) {
    keyInput.add(new Option(key.name.replace('b','♭').replace('#','♯')+(key.mode==='minor'?' 小调':' 大调'),String(index)));
  }
  keyInput.value = '7';
  const handInput = el('scoreWritingHand');
  const lengthInput = el('scoreWritingLength');
  const keyboard = el('scoreKeyboard');
  const keyboardKeys = new Map();
  let writing = false;
  let previousDigital;
  let keyboardLow = 48;


  const formatButtons = {staff:el('scoreStaffFormat'),numbered:el('scoreNumberedFormat')};
  const degreeKeys = el('scoreDegreeKeys');
  const scoreFonts = {
    kai:'KaiTi, STKaiti, SimSun, "Songti SC", serif',
    song:'SimSun, "Songti SC", "Noto Serif CJK SC", serif',
    sans:'"Microsoft YaHei", "PingFang SC", sans-serif',
  };
  const fontInput = el('scoreFont'), sizeInput = el('scoreFontSize');
  const creditFonts = ['title','composer','lyricist'].map(role=>{
    const input = el('score'+role[0].toUpperCase()+role.slice(1)+'Font');
    for (const [font,label] of [['','跟随谱面'],['kai','楷体'],['song','宋体'],['sans','黑体']]) input.add(new Option(label,font));
    return {role,input};
  });
  const sizeScale = () => Number(sizeInput.value)/100;
  let writingFormat = 'staff';

  function setTypography(target) {
    target.style.setProperty('--notation-font',scoreFonts[fontInput.value]);
    target.style.setProperty('--notation-scale',String(sizeScale()));
    for (const {role,input} of creditFonts) target.style.setProperty('--score-'+role+'-font',scoreFonts[input.value] || scoreFonts[fontInput.value]);
    target.style.fontFamily = scoreFonts[fontInput.value];
  }
  function applyScoreTypography() {
    setTypography(notation);
    const host = notation.querySelector('.score-vex-host');
    if (host) host.style.zoom = sizeScale();
  }
  for (const input of [fontInput,sizeInput,...creditFonts.map(({input})=>input)]) input.addEventListener('change',applyScoreTypography);

  function degreeMidi(degree) {
    return keyboardLow+12 + MeldScoreWriter.numberedTonic(writtenKey()).midi-60 + MeldScoreWriter.degreeOffsets[degree-1];
  }

  for (let degree=0;degree<=7;degree++) {
    const button=document.createElement('button');
    button.type='button';
    button.textContent=String(degree);
    button.setAttribute('aria-label',degree ? '音级 '+degree : '休止符 0');
    button.addEventListener('click',()=>{
      if (!degree) { if(!take)appendWritten(); return; }
      const id=Symbol();
      startKey(id,degreeMidi(degree));
      setTimeout(()=>endKey(id),180);
    });
    degreeKeys.append(button);
  }

  function numberedNotation(data, expression) {
    const root=document.createElement('div');
    root.className='score-numbered';
    root.dataset.barBeats=data.beatsPerBar;
    if (data.title) {
      const title=document.createElement('h3');
      title.className='score-numbered-title';
      title.textContent=data.title;
      root.append(title);
    }
    const info=document.createElement('p');
    info.className='score-numbered-info';
    info.textContent='1 = '+data.tonic.replace('b','♭').replace('#','♯')+'　'+data.meter+(expression?'　'+expression:'');
    root.append(info);
    data.bars.forEach((bar,index)=>{
      const staves=data.recognized ? bar.voices : bar;
      const measure=document.createElement('section');
      measure.className='score-numbered-measure';
      measure.dataset.measure=String(index);
      if (data.recognized) {
        measure.dataset.start=bar.start;
        measure.dataset.end=bar.end;
      }
      const heading=document.createElement('small');
      heading.textContent='第 '+(bar.number || index+1)+' 小节'+(bar.meter ? ' · '+bar.meter : '');
      measure.append(heading);
      for(const {name,voices} of staves){
        for(const [voiceIndex,voice] of voices.entries()){
          const row=document.createElement('div');
          row.className='score-numbered-row';
          const part=document.createElement('small');
          part.textContent=voiceIndex ? name+' '+(voiceIndex+1) : name;
          row.append(part);
          for(const note of voice){
            const token=document.createElement('span');
            token.className='score-numbered-token';
            token.dataset.ticks=data.recognized ? note.length*8 : note.length;
            token.dataset.onset=data.recognized ? note.start : note.start/8;
            const digits=document.createElement('span');
            digits.className='score-numbered-digits';
            for(const label of note.labels){
              const digit=document.createElement('span');
              digit.textContent=label.text;
              digit.dataset.above=label.octave>0?'·'.repeat(label.octave):'';
              digit.dataset.below=label.octave<0?'·'.repeat(-label.octave):'';
              digits.append(digit);
            }
            token.append(digits);
            const rest = note.labels.every(label=>label.text==='0');
            const extension = data.recognized ? note.extension : Math.max(0,Math.floor(note.length/8)-1);
            if (extension) token.append((rest ? ' 0' : ' –').repeat(extension));
            if (data.recognized) {
              token.dataset.lines=note.lines;
              if (note.dots) token.append('.'.repeat(note.dots));
              if (note.tuplet || note.detail) {
                const timing=document.createElement('sup');
                timing.textContent=note.tuplet ? String(note.tuplet) : Number(note.length.toFixed(2))+' 拍';
                token.append(timing);
              }
            }
            if (note.to && !rest) token.append('⌒');
            row.append(token);
          }
          measure.append(row);
        }
      }
      root.append(measure);
    });
    return root;
  }

  function updateKeyboardHighlight(seconds = null) {
    if (!writing) return;
    const keys = new Set();
    for (const key of heldKeys.values()) keys.add(key.midi);
    if (seconds !== null) {
      const shift = playback?.transpose ?? 0;
      for (const note of score.events) {
        if (note.time > seconds) break;
        if (note.end > seconds) keys.add(note.midi + shift);
      }
    }
    for (const [midi, button] of keyboardKeys) button.classList.toggle('is-sounding',keys.has(midi));
  }

  function renderKeyboard() {
    const keys = [];
    let white = 0;
    const chords = MeldScoreWriter.chordsFor(writtenKey());
    keyboardKeys.clear();
    for (let midi = keyboardLow; midi < keyboardLow+36; midi++) {
      const pitch = MeldScoreWriter.pitch(midi);
      const sharp = pitch.includes('#');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.midi = midi;
      const shortcut = Object.keys(shortcuts).find(code=>shortcuts[code]===midi-keyboardLow-12);
      if (shortcut) {
        button.dataset.shortcut = shortcut.slice(3);
        button.setAttribute('aria-keyshortcuts',shortcut.slice(3));
      }
      button.ariaLabel = pitch;
      button.title = pitch;
      button.className = sharp ? 'score-black-key' : 'score-white-key';
      if (sharp) button.style.left = (white/21*100)+'%';
      else white++;
      const chord = chords.get(midi%12);
      if (chord || pitch.startsWith('C') && !sharp) {
        const caption = document.createElement('span');
        caption.textContent = pitch.startsWith('C') && !sharp ? [pitch,chord].filter(Boolean).join(' · ') : chord;
        button.title = [pitch,chord].filter(Boolean).join(' · ');
        button.append(caption);
      }
      keys.push(button);
      keyboardKeys.set(midi,button);
    }
    keyboard.replaceChildren(...keys);
    el('scoreKeyboardRange').textContent = MeldScoreWriter.pitch(keyboardLow)+'–'+MeldScoreWriter.pitch(keyboardLow+35);
    el('scoreKeyboardLower').disabled = keyboardLow <= 12;
    el('scoreKeyboardRaise').disabled = keyboardLow >= 84;
    updateKeyboardHighlight(playback ? position : null);
  }

  const heldKeys = new Map();
  const gestures = new Map();
  const shortcuts = {KeyA:0,KeyW:1,KeyS:2,KeyE:3,KeyD:4,KeyF:5,KeyT:6,KeyG:7,KeyY:8,KeyH:9,KeyU:10,KeyJ:11,KeyK:12};
  const recordButton = el('scoreWritingRecord');
  const beatsInput = el('scoreWritingBeats');
  const unitInput = el('scoreWritingUnit');
  const tempoInput = el('scoreWritingTempo');
  let settings = [4,4,96];
  let take;
  let queuedRender = 0;
  const metronomeButton = el('scoreMetronome');
  let metronomeEnabled = false;
  let metronome;
  let metronomeRevision = 0;

  async function refreshScoreMetronome() {
    const revision = ++metronomeRevision;
    if (metronome) {
      clearInterval(metronome.timer);
      metronome.output.disconnect();
      metronome = null;
    }
    if (!metronomeEnabled || !writing && !playback) return;
    try {
      const context = getAudioContext();
      if (context.state !== 'running') await context.resume();
      if (revision !== metronomeRevision) return;
      const output = context.createGain();
      output.connect(context.destination);
      const transport = playback;
      const clicks = transport && scoreModule.scoreMetronomeClicks(score);
      if (clicks) {
        let index = clicks.findIndex(click=>click.time >= transport.offset - .001);
        if (index < 0) index = clicks.length;
        const schedule = () => {
          const now = context.currentTime;
          while (index < clicks.length) {
            const click = clicks[index];
            const at = transport.start + (click.time - transport.offset) / transport.rate;
            if (at > now + .11) return;
            if (at >= now - .01) playMetronomeClick(context,output,Math.max(now + .002,at),click.accent);
            index++;
          }
        };
        metronome = {output,timer:setInterval(schedule,25)};
        schedule();
        return;
      }
      const [numerator,denominator,bpm] = settings;
      const beatSeconds = 60 / bpm * 4 / denominator;
      const interval = beatSeconds / (transport?.rate || 1);
      let beat = transport ? Math.ceil((transport.offset - .001) / beatSeconds) : 0;
      let next = transport ? transport.start + (beat * beatSeconds - transport.offset) / transport.rate : context.currentTime + .035;
      const schedule = () => {
        const now = context.currentTime;
        if (next < now - .01) {
          const missed = Math.ceil((now - next) / interval);
          next += missed * interval;
          beat += missed;
        }
        while (next < now + .11) {
          if (transport && beat * beatSeconds >= score.duration) return;
          playMetronomeClick(context, output, Math.max(now + .002,next), beat % numerator === 0);
          next += interval;
          beat++;
        }
      };
      metronome = {output,timer:setInterval(schedule,25)};
      schedule();
    } catch {
      if (revision === metronomeRevision) {
        setScoreMetronome(false);
        status('无法启动节拍器。',true);
      }
    }
  }
  function setScoreMetronome(active) {
    metronomeEnabled = active;
    metronomeButton.setAttribute('aria-pressed',String(active));
    el('scoreNotationMetronome').setAttribute('aria-pressed',String(active));
    refreshScoreMetronome();
  }
  metronomeButton.addEventListener('click',()=>setScoreMetronome(!metronomeEnabled));
  el('scoreNotationMetronome').addEventListener('click',()=>setScoreMetronome(!metronomeEnabled));

  function canPlayKeys(event) {
    return writing && !el('scoreView').hidden && !document.querySelector('dialog[open]') &&
      !event.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable=false])');
  }

  function startKey(id,midi,chain = undefined) {
    if (heldKeys.has(id)) return;
    const began = performance.now();
    if (take && take.start===null) {
      take.start = began;
      status('录制中 · 点「停止录制」后写入谱表。');
    }
    const key = {midi,began,chain,take};
    heldKeys.set(id,key);
    if (!take && el('scoreWritingInput').checked) appendWritten(midi);
    updateKeyboardHighlight(playback ? position : null);
    (async () => {
      try {
        const context = getAudioContext();
        if (context.state!=='running') await context.resume();
        const instrument = instrumentInput.value;
        if (!sampledInstrumentReady(instrument,context)) await prepareSampledInstrument(instrument,context);
        if (heldKeys.get(id)!==key || el('scoreView').hidden) return;
        key.voice = schedulePatchVoice(instrument,midi,context.currentTime+.008,20,LAB_DEFAULTS[instrument],context.destination,.6);
      } catch {
        if (heldKeys.get(id)===key) status('钢琴采样暂时无法试听。',true);
      }
    })();
  }

  function endKey(id, ended = performance.now()) {
    const key = heldKeys.get(id);
    if (!key) return;
    heldKeys.delete(id);
    key.voice?.release?.();
    if (take && key.take === take) {
      take.notes.push({midi:key.midi,start:key.began-take.start,end:ended-take.start,chain:key.chain});
    }
    updateKeyboardHighlight(playback ? position : null);
  }
  function releaseWriterKeys() {
    const now = performance.now();
    for (const id of heldKeys.keys()) endKey(id,now);
    gestures.clear();
  }

  function updateRecordingControls() {
    recordButton.textContent = take ? '■ 停止录制' : '● 实时录制';
    recordButton.setAttribute('aria-pressed',String(Boolean(take)));
    for (const input of [handInput,beatsInput,unitInput,tempoInput,lengthInput,titleInput,composerInput,lyricistInput,expressionInput,keyInput,instrumentInput,el('scoreWritingRest')]) input.disabled = Boolean(take);
    updateWritePosition();
    updateControls();
  }

  function finishTake(render = true) {
    releaseWriterKeys();
    if (!take) return;
    const {hand,notes} = take;
    take = null;
    updateRecordingControls();
    if (!notes.length) { status('本次没有录到音符。'); return; }
    if (!writer.record(hand,notes)) { status('这段录制超出 128 小节，未加入谱面。',true); return; }
    status('已录入 '+notes.length+' 次按键。可试听，也可撤销本次录制。');
    if (render) renderWrittenScore();
  }

  recordButton.addEventListener('click',()=>{
    if (take) {finishTake();return;}
    releaseWriterKeys();
    stopTransport();
    take = {hand:handInput.value,start:null,notes:[]};
    updateRecordingControls();
    status('等待第一个音 · 开始弹奏后计时，再点「停止录制」。');
    recordButton.blur();
  });

  for (const input of [beatsInput,unitInput,tempoInput]) input.addEventListener('change',()=>{
    const next = [Number(beatsInput.value),Number(unitInput.value),Number(tempoInput.value)];
    if (writer.configure(...next)) {
      settings = next;
      if (!playback) refreshScoreMetronome();
      status('');
      renderWrittenScore();
    } else {
      [beatsInput.value,unitInput.value,tempoInput.value] = settings;
      status('请选择有效拍号和 30–300 BPM，且乐谱总长需在 128 小节以内。',true);
    }
  });

  document.addEventListener('keydown',event=>{
    if (!canPlayKeys(event) || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing ||
        (!Object.hasOwn(shortcuts,event.code) && !(writingFormat==='numbered' && /^[0-7]$/.test(event.key)))) return;
    event.preventDefault();
    if (event.repeat) return;
    if (Object.hasOwn(shortcuts,event.code)) startKey(event.code,keyboardLow+12+shortcuts[event.code]);
    else if (event.key==='0') { if(!take)appendWritten(); }
    else startKey(event.code,degreeMidi(Number(event.key)));
  });
  document.addEventListener('keyup',event=>endKey(event.code));
  window.addEventListener('blur',releaseWriterKeys);

  keyboard.addEventListener('pointerdown',event=>{
    const key = event.target.closest('button[data-midi]');
    if (!key || event.button!==0) return;
    event.preventDefault();
    if (document.activeElement?.matches('input,select,textarea')) document.activeElement.blur();
    keyboard.setPointerCapture(event.pointerId);
    const id = 'pointer:'+event.pointerId;
    const gesture = {x:event.clientX,y:event.clientY,midi:Number(key.dataset.midi),chain:Symbol()};
    gestures.set(id,gesture);
    startKey(id,gesture.midi,gesture.chain);
  });
  keyboard.addEventListener('pointermove',event=>{
    const id = 'pointer:'+event.pointerId;
    const gesture = gestures.get(id);
    if (!gesture) return;
    const dx = event.clientX-gesture.x, dy = event.clientY-gesture.y;
    const steps = Math.min(200,Math.ceil(Math.hypot(dx,dy)/4));
    for (let index=1; index<=steps; index++) {
      const key = document.elementFromPoint(gesture.x+dx*index/steps,gesture.y+dy*index/steps)?.closest('button[data-midi]');
      const midi = key && keyboard.contains(key) ? Number(key.dataset.midi) : null;
      if (midi===gesture.midi) continue;
      endKey(id);
      gesture.midi = midi;
      if (midi!==null) startKey(id,midi,gesture.chain);
    }
    gesture.x = event.clientX;
    gesture.y = event.clientY;
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) keyboard.addEventListener(type,event=>{
    const id = 'pointer:'+event.pointerId;
    endKey(id);
    gestures.delete(id);
  });
  keyboard.addEventListener('click',event=>{
    const key = event.target.closest('button[data-midi]');
    if (!key || event.detail) return;
    const id = Symbol();
    startKey(id,Number(key.dataset.midi));
    setTimeout(()=>endKey(id),180);
  });

  function updateWritePosition() {
    const ticks = writer.position(handInput.value);
    const bar = writer.barLength();
    el('scoreWritingPosition').textContent = MeldScoreWriter.handNames[handInput.value]+' · 第 '+(Math.floor(ticks/bar)+1)+' 小节 · 第 '+(ticks%bar/writer.beatLength()+1)+' 拍';
    const undoButton = el('scoreWritingUndo');
    undoButton.disabled = Boolean(take) || !writer.hasHistory();
    undoButton.textContent = writer.lastActionCleared() ? '撤销删除' : '撤销录入';
    el('scoreWritingClear').disabled = Boolean(take) || !writer.hasEntries();
  }

  function renderWrittenScore(keepTransport = false) {
    const title = titleInput.value.trim() || '未命名钢琴谱';
    updateWritePosition();
    const key = writtenKey();
    const metadata = {
      composer:authorName(composerInput),lyricist:authorName(lyricistInput),expression:expressionInput.value.trim(),key,
      instrument:instrumentInput.value,instrumentName:instrumentInput.selectedOptions[0].textContent,
    };
    showDigital(writer.musicXml(title,metadata),title+'.musicxml','',{title,...metadata,numbered:writingFormat==='numbered'?writer.numbered(key):null},keepTransport===true);
  }

  function setWriting(active) {
    if (!active) {
      finishTake(false);
      setScoreMetronome(false);
      cancelAnimationFrame(queuedRender);
      queuedRender = 0;
    }
    writing = active;
    el('scoreView').toggleAttribute('data-writing',active);
    el('scoreOriginalPanel').hidden = active;
    el('scoreWritingTools').hidden = !active;
    el('scoreKeyboardPanel').hidden = !active;
    writeButton.setAttribute('aria-pressed',String(active));
    writeButton.textContent=active?'返回原谱':'写乐谱';
    el('scoreFormat').hidden=!active;
    el('scoreCreditFonts').hidden=!active;
    updateWritingFormat();
  }

  function updateWritingFormat() {
    for (const [format,button] of Object.entries(formatButtons)) button.setAttribute('aria-pressed',String(writingFormat===format));
    const numbered = writing && writingFormat==='numbered';
    degreeKeys.hidden=!numbered;
  }

  for (const [format,button] of Object.entries(formatButtons)) button.addEventListener('click',()=>{
    if (writingFormat===format) return;
    writingFormat=format;
    updateWritingFormat();
    renderWrittenScore(Boolean(scoreDocument) && !queuedRender);
  });
  writeButton.addEventListener('click',()=>{
    if (writing) {
      setWriting(false);
      const saved = previousDigital;
      previousDigital = null;
      showDigital(saved?.raw || source?.raw,saved?.name || source?.file.name,saved?.bpm,null,false,{previewTempo:saved?.previewTempo});
      return;
    }
    previousDigital = scoreDocument ? readDigitalSnapshot() : null;
    if (recognitionRequest) resetRecognition();
    audioRecognition?.abort();
    originalAudio.pause();
    status('');
    setWriting(true);
    renderKeyboard();
    renderWrittenScore();
  });

  function appendWritten(midi = null) {
    if (!writer.append(handInput.value,Number(lengthInput.value)*2,midi)) {
      status('当前谱表已达到 128 小节。',true);
      return;
    }
    status('');
    updateWritePosition();
    if (!queuedRender) queuedRender = requestAnimationFrame(()=>{
      queuedRender = 0;
      if (writing) renderWrittenScore();
    });
  }
  el('scoreWritingRest').addEventListener('click', () => appendWritten());
  el('scoreWritingClear').addEventListener('click', () => {
    if (take || !writer.clear()) return;
    releaseWriterKeys();
    cancelAnimationFrame(queuedRender);
    queuedRender = 0;
    status('全曲音符和休止符已清空。点击「撤销删除」可恢复。');
    renderWrittenScore();
  });
  el('scoreWritingUndo').addEventListener('click', () => {
    const hand = writer.undo();
    if (hand === null) {
      status('当前拍号下恢复会超过 128 小节。请调回原拍号后再撤销删除。',true);
      return;
    }
    if (hand && hand !== 'score') handInput.value = hand;
    status(hand === 'score' ? '已恢复全曲。' : '');
    renderWrittenScore();
  });
  for (const input of [handInput,lengthInput]) input.addEventListener('change',updateWritePosition);
  for (const input of [titleInput,composerInput,lyricistInput,expressionInput]) input.addEventListener('change',renderWrittenScore);
  keyInput.addEventListener('change',()=>{
    renderKeyboard();
    renderWrittenScore();
  });
  for (const [id, delta] of [['scoreKeyboardLower',-12],['scoreKeyboardRaise',12]]) {
    el(id).addEventListener('click', () => {
      keyboardLow = Math.max(12,Math.min(84,keyboardLow+delta));
      renderKeyboard();
    });
  }

  function playbackStatus(message) {
    const output = el('scorePlaybackStatus');
    output.textContent = message;
    output.hidden = !message;
    const notationStatus = el('scoreNotationStatus');
    notationStatus.textContent = message;
    notationStatus.hidden = !message;
  }

  function setScorePlaybackAvailable(available) {
    for (const id of ['scorePlaybackControls','scoreExportMenu','scoreImport']) el(id).hidden = !available;
  }

  function updateControls() {
    const playable = Boolean(score?.events?.length);
    playButton.disabled = !playable || Boolean(take);
    playButton.textContent = playback || preparing ? '暂停' : '播放';
    el('scoreStop').disabled = !(playback || preparing || position);
    el('scoreNotationPlay').disabled = playButton.disabled;
    el('scoreNotationPlay').textContent = playButton.textContent;
    el('scoreNotationStop').disabled = el('scoreStop').disabled;
    el('scoreNotationMetronome').disabled = !playable;
    el('scoreMidi').disabled = !playable || Boolean(take);
    el('scoreImport').disabled = !playable || Boolean(take);
    el('scorePrint').disabled = !scoreDocument || Boolean(take);
    el('scoreXmlExport').disabled = !scoreDocument || Boolean(take);
    el('scorePosition').textContent = playable ? (position / rate()).toFixed(1) + ' / ' + (score.duration / rate()).toFixed(1) + ' 秒' : '';
  }

  function stopTransport(reset = true) {
    transportId++;
    if (preparing) playbackStatus(scoreWarnings);
    preparing = false;
    if (playback) {
      clearInterval(playback.timer);
      playback.output.disconnect();
      for (const voice of playback.voices) {
        if (!voice.meldEnded) {
          try { voice.stop(); } catch {}
        }
      }
      playback = null;
      refreshScoreMetronome();
    }
    if (reset) {
      position = 0;
      renderer?.cursor?.hide();
      renderer?.cursor?.reset();
      for (const token of notation.querySelectorAll('.score-numbered-token.playing')) token.classList.remove('playing');
    }
    updateKeyboardHighlight();
    updateControls();
  }
  window.MeldSmartScore = { stop:() => {
    setScoreMetronome(false);
    originalAudio.pause();
    audioRecognition?.abort();
    if (writing) finishTake();
    stopTransport();
  } };

  function loadRenderer() {
    return notationModule ||= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './score-notation/opensheetmusicdisplay.min.js';
      script.onload = () => {
        const constructor = window.opensheetmusicdisplay?.OpenSheetMusicDisplay;
        if (constructor) resolve(constructor);
        else reject(Error('无法初始化五线谱组件。'));
      };
      script.onerror = () => reject(Error('五线谱组件暂时无法加载。'));
      document.head.append(script);
    }).catch(error => { notationModule = null; throw error; });
  }

  function readPlaybackScore() {
    stopTransport();
    const input = Number(el('scoreTempo').value);
    score = scoreModule.parseScore(scoreDocument, input >= 10 && input <= 400 ? input : undefined);
    const manualTempo = score.needsTempo || input > 0 || el('scoreTempoField').dataset.required === 'true';
    if (score.needsTempo) el('scoreTempoField').dataset.required = 'true';
    const usingPreviewTempo = score.needsTempo && previewTempo;
    if (usingPreviewTempo) score = scoreModule.parseScore(scoreDocument,previewTempo);
    el('scoreTempoField').hidden = !manualTempo;
    el('scorePreviewTempoField').hidden = !manualTempo;
    el('scorePreviewTempo').value = el('scoreTempo').value;
    el('scorePreviewTempo').placeholder = usingPreviewTempo ? String(previewTempo) : '';
    el('scoreTempo').placeholder = usingPreviewTempo ? String(previewTempo) : 'BPM';
    const messages = [...score.warnings];
    if (usingPreviewTempo && score.events.length) messages.unshift('原谱未标速度，暂按 ' + previewTempo + ' BPM 试听。');
    if (score.needsTempo) messages.unshift('原谱缺少起始速度。输入 BPM 后可播放、导出或加入编曲。');
    else if (!score.events.length) messages.unshift('这份乐谱没有可演奏的音符。');
    scoreWarnings = messages.join(' ');
    playbackStatus(scoreWarnings);
    updateControls();
  }

  function writtenHeader(metadata) {
    const header = document.createElement('header');
    header.className = 'score-paper-header';
    const title = document.createElement('h3');
    title.textContent = metadata.title;
    const descriptors = document.createElement('div');
    const credits = document.createElement('div');
    credits.className = 'score-paper-credits';
    const line = (column,text,role) => {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      if (role) paragraph.className = 'score-paper-'+role;
      column.append(paragraph);
    };
    const keyName = metadata.key.name.replace('b','♭').replace('#','♯');
    line(descriptors,keyName+(metadata.key.mode==='minor'?' 小调':' 大调'));
    line(descriptors,'配器：'+metadata.instrumentName);
    if (metadata.composer) line(credits,'作曲：'+metadata.composer,'composer');
    if (metadata.lyricist) line(credits,'作词：'+metadata.lyricist,'lyricist');
    header.append(title,descriptors,credits);
    return header;
  }

  async function showDigital(raw, name, bpm = '', metadata = null, keepTransport = false, options = {}) {
    const ticket = ++notationId;
    if (!keepTransport) stopTransport();
    renderer?.clear();
    digitalName = name || '';
    renderer = null;
    if (!keepTransport) {
      score = scoreDocument = null;
      previewTempo = options.previewTempo;
      if (!options.preserveHistory) {
        digitalUndo.length = 0;
        digitalRedo.length = 0;
        notationZoom = 1;
      }
      updateControls();
    }
    el('scoreNotationTools').hidden = true;
    notation.replaceChildren();
    notation.hidden = true;
    el('scorePrint').disabled = true;
    if (!keepTransport) el('scoreXmlExport').disabled = true;
    el('scoreEdit').hidden = true;
    editStatus.textContent = '';
    el('scoreDigitalEmpty').hidden = false;
    el('scoreDigitalEmpty').textContent = raw ? '正在排版乐谱…' : '导入数字乐谱，或识别图片、PDF 和音频中的音符。';
    if (!keepTransport) {
      setScorePlaybackAvailable(false);
      el('scoreTempo').value = bpm;
      delete el('scoreTempoField').dataset.required;
      el('scoreTempoField').hidden = true;
      el('scorePreviewTempoField').hidden = true;
      playbackStatus('');
    }
    if (!raw) {
      updateDigitalHistory();
      return;
    }
    let next;
    let host;
    try {
      const parser = await import('./smart-score-data.mjs');
      if (ticket !== notationId) return;
      const doc = parser.toPartwise(new DOMParser().parseFromString(raw, 'application/xml'));
      const numbered = metadata?.numbered || parser.readNumberedScore(doc);
      const Renderer = numbered ? null : await loadRenderer();
      if (ticket !== notationId) return;
      host = numbered ? numberedNotation(numbered,metadata?.expression) : document.createElement('div');
      if (!numbered) host.className='score-vex-host';
      const paper = document.createElement('div');
      paper.className = 'score-notation-paper';
      if (metadata) paper.append(writtenHeader(metadata));
      paper.append(host);
      notation.append(paper);
      notation.hidden = false;
      applyNotationZoom();
      applyScoreTypography();
      notation.setAttribute('aria-label', numbered ? '数字简谱' : '数字五线谱');
      if (Renderer) {
        next = new Renderer(host, {autoResize:false, backend:'svg', followCursor:false,
          drawTitle:!metadata, drawComposer:!metadata, drawLyricist:!metadata,
          pageFormat:'A4_P', cursorsOptions:[{type:0, color:'#6650b5', alpha:.35, follow:false}]});
        await next.load(doc);
        if (ticket !== notationId) {
          next.clear();
          host.remove();
          return;
        }
        next.render();
        notationWidth = notation.clientWidth;
        renderer = next;
      }
      scoreModule = parser;
      scoreDocument = doc;
      el('scoreDigitalEmpty').hidden = true;
      setScorePlaybackAvailable(true);
      el('scorePrint').disabled = false;
      el('scoreXmlExport').disabled = false;
      if (keepTransport) {
        updateControls();
        if (position || playback) moveCursor(position,true);
      } else readPlaybackScore();
      updateEditor();
      updateDigitalHistory();
      return true;
    } catch (error) {
      next?.clear();
      host?.remove();
      if (ticket !== notationId) return;
      notation.hidden = true;
      el('scoreDigitalEmpty').textContent = error.message || '无法排版这份乐谱。';
    }
  }

  function moveCursor(seconds, reset = false) {
    const cursor = renderer?.cursor;
    if (!cursor?.Iterator) {
      const numbered=notation.querySelector('.score-numbered');
      if (!numbered) return;
      for (const token of numbered.querySelectorAll('.playing')) token.classList.remove('playing');
      const bars=[...numbered.querySelectorAll('[data-measure]')];
      const bar=bars.findLast(node=>node.dataset.start === undefined
        ? score.timeAt(Number(node.dataset.measure)*Number(numbered.dataset.barBeats))<=seconds
        : score.timeAt(Number(node.dataset.start))<=seconds && seconds<score.timeAt(Number(node.dataset.end)));
      if (!bar) return;
      for (const token of bar.querySelectorAll('[data-onset]')) {
        const start=Number(token.dataset.onset);
        token.classList.toggle('playing', seconds >= score.timeAt(start) && seconds < score.timeAt(start+Number(token.dataset.ticks)/8));
      }
      return;
    }
    if (reset || cursor.Iterator.EndReached) cursor.reset();
    const timestamp = () => score.timeAt(cursor.Iterator.CurrentSourceTimestamp.RealValue * 4);
    while (!cursor.Iterator.EndReached && timestamp() < seconds - .025) {
      cursor.Iterator.moveToNext();
      if (cursor.Iterator.EndReached) {
        cursor.Iterator.moveToPrevious();
        break;
      }
      if (timestamp() > seconds + .025) {
        cursor.Iterator.moveToPrevious();
        break;
      }
    }
    if (!cursor.Iterator.EndReached) {
      cursor.show();
      cursor.update();
      const indicator = cursor.cursorElement;
      const offset = indicator && indicator.getBoundingClientRect().top - notation.getBoundingClientRect().top;
      if (offset > notation.clientHeight - 80) {
        notation.scrollTop += offset - 30;
      }
    }
  }

  function tick() {
    const p = playback;
    if (!p) return;
    const now = p.context.currentTime;
    position = Math.max(p.offset, p.offset + (now - p.start) * p.rate);
    if (position >= score.duration) {
      const loop = el('scoreLoop').checked;
      stopTransport();
      if (loop) startTransport();
      return;
    }
    while (p.index < score.events.length && score.events[p.index].time <= position + .14 * p.rate) {
      const note = score.events[p.index++];
      const midi = note.midi + p.transpose;
      const start = Math.max(note.time, p.offset);
      if (note.end <= position || midi < 0 || midi > 127) continue;
      const when = Math.max(now + .005, p.start + (start - p.offset) / p.rate);
      for (const voice of schedulePatchVoice(p.instrument, midi, when,
        (note.end - Math.max(position, start)) / p.rate, LAB_DEFAULTS[p.instrument], p.output, note.velocity)) {
        p.voices.add(voice);
        voice.addEventListener('ended', () => p.voices.delete(voice), {once:true});
      }
    }
    moveCursor(position);
    updateKeyboardHighlight(position);
    updateControls();
  }

  async function startTransport() {
    if (!score?.events?.length) return;
    originalAudio.pause();
    const ticket = ++transportId;
    const instrument = el('scoreInstrument').value;
    preparing = true;
    updateControls();
    playbackStatus('正在准备采样音色…');
    try {
      const context = getAudioContext();
      await context.resume();
      await prepareSampledInstrument(instrument, context);
      if (ticket !== transportId) return;
      const output = context.createGain();
      output.gain.value = .45;
      output.connect(context.destination);
      const playingRate = rate();
      playback = {context, output, instrument, rate:playingRate, transpose:transpose(),
        start:context.currentTime + .045, offset:position, index:score.events.findIndex(note => note.end > position), voices:new Set()};
      if (playback.index < 0) playback.index = score.events.length;
      refreshScoreMetronome();
      preparing = false;
      playbackStatus(scoreWarnings);
      moveCursor(position, true);
      playback.timer = setInterval(tick, 30);
      tick();
    } catch (error) {
      if (ticket !== transportId) return;
      stopTransport(false);
      playbackStatus(error.message || '音色暂时无法播放。');
    }
  }

  playButton.addEventListener('click', () => playback || preparing ? stopTransport(false) : startTransport());
  originalAudio.addEventListener('play',()=>stopTransport(false));
  el('scoreStop').addEventListener('click', () => stopTransport());
  el('scoreTempo').addEventListener('change', readPlaybackScore);
  el('scoreNotationPlay').addEventListener('click', () => playButton.click());
  el('scoreNotationStop').addEventListener('click', () => el('scoreStop').click());
  el('scorePreviewTempo').addEventListener('change', event => {
    el('scoreTempo').value = event.target.value;
    readPlaybackScore();
  });
  for (const id of ['scoreRate','scoreTranspose','scoreInstrument']) el(id).addEventListener('change', () => {
    if (writing && id==='scoreInstrument') {
      releaseWriterKeys();
      renderWrittenScore();
      return;
    }
    const wasPlaying = playback || preparing;
    stopTransport(false);
    if (wasPlaying) startTransport();
  });
  el('scoreMidi').addEventListener('click', () => {
    downloadDigital(scoreModule.scoreMidi(score, 1, transpose()), '.mid', 'audio/midi');
  });
  el('scoreImport').addEventListener('click', () => {
    if (layoutLocked()) { playbackStatus('请先结束编曲台正在进行的录制。'); return; }
    const instrument = el('scoreInstrument').value;
    const tuning = transpose();
    const scale = arrangement.bpm / (arrangement.baseBpm * rate());
    const tracks = score.tracks.map(part => createArrangementTrack(instrument, part.name, part.notes.flatMap(note => {
      const midi = note.midi + tuning;
      if (midi < 0 || midi > 127) return [];
      const start = score.timeAt(note.start);
      return [{midi, start:start * scale, duration:(score.timeAt(note.start + note.duration) - start) * scale, velocity:note.velocity}];
    }))).filter(track => track.notes.length);
    if (!tracks.length) { playbackStatus('移调后的音高超出 MIDI 范围，无法导入。'); return; }
    arrangement.tracks.push(...tracks);
    calculateArrangementDuration();
    persistArrangement();
    switchView('arrangement');
    renderArrangement();
    showToast('已加入 ' + tracks.length + ' 条乐谱音轨');
  });
  el('scorePrint').addEventListener('click', () => {
    stopTransport();
    const sheets = Array.from(notation.querySelectorAll('svg')).filter(svg => !svg.parentElement.closest('svg'));
    const numbered = notation.querySelector('.score-numbered');
    if (!sheets.length && !numbered) return;
    const frame = document.createElement('iframe');
    frame.className = 'score-print-frame';
    frame.title = '打印数字乐谱';
    document.body.append(frame);
    const printDocument = frame.contentDocument;
    printDocument.title = digitalName;
    const style = printDocument.createElement('style');
    style.textContent = '@page {size:A4;margin:8mm} body {margin:0;background:#fff} svg {display:block;width:100%;height:auto;break-inside:avoid} svg + svg {break-before:page}';
    printDocument.head.append(style);
    const header = notation.querySelector('.score-paper-header');
    if (header) {
      const paperStyle = '#scorePrintFirst {break-inside:avoid} #scorePrintFirst svg {max-height:245mm} svg text {font-family:var(--notation-font)!important} ';
      const headerStyle = '.score-paper-header {font-family:var(--notation-font);font-size:calc(11pt * var(--notation-scale));display:grid;grid-template-columns:1fr 1fr;padding:0 5mm} .score-paper-header h3 {font-family:var(--score-title-font);grid-column:1 / -1;text-align:center;margin:0 0 4mm;font-size:calc(22pt * var(--notation-scale))} .score-paper-header p {margin:0 0 2mm} .score-paper-credits {text-align:right} .score-paper-composer {font-family:var(--score-composer-font)} .score-paper-lyricist {font-family:var(--score-lyricist-font)}';
      style.textContent += paperStyle+headerStyle;
      const first = printDocument.createElement('div');
      first.id = 'scorePrintFirst';
      first.append(printDocument.importNode(header,true));
      if (sheets.length) first.append(printDocument.importNode(sheets.shift(),true));
      printDocument.body.append(first);
    }
    setTypography(printDocument.body);
    const layoutSheet = [...document.styleSheets].find(sheet=>sheet.ownerNode?.getAttribute('href')?.startsWith('smart-score.css'));
    if (layoutSheet) {
      style.textContent += [...layoutSheet.cssRules].filter(rule=>rule.selectorText?.startsWith('.score-numbered'))
        .map(rule=>rule.cssText).join('\n');
    }
    for (const sheet of sheets) printDocument.body.append(printDocument.importNode(sheet,true));
    if (numbered) printDocument.body.append(printDocument.importNode(numbered,true));
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } finally { frame.remove(); }
  });

  const recognitionButton = el('scoreRecognize');
  const recognitionNotes = el('scoreRecognitionNotes');
  let recognitionRequest;

  function recognitionStatus(message, failed = false) {
    const output = el('scoreRecognitionStatus');
    output.textContent = message;
    output.hidden = !message;
    output.toggleAttribute('data-error', failed);
  }

  function resetRecognition() {
    recognitionRequest?.abort();
    recognitionRequest = null;
    recognitionButton.disabled = false;
    recognitionNotes.replaceChildren();
    recognitionNotes.hidden = true;
    recognitionStatus('');
  }

  async function recognitionImage(item, selectedPage, preferLineDetail) {
    const draft = document.createElement('canvas');
    if (item.type === 'pdf') {
      const page = await item.pdf.getPage(selectedPage);
      const natural = page.getViewport({scale:1});
      const scale = Math.min(300 / 72, 4200 / Math.max(natural.width, natural.height));
      const sized = page.getViewport({scale});
      draft.width = Math.max(1,Math.ceil(sized.width));
      draft.height = Math.max(1,Math.ceil(sized.height));
      await page.render({canvas:draft,viewport:sized,intent:'print'}).promise;
    } else {
      const photo = new Image();
      photo.src = item.url;
      await photo.decode();
      const longestSide = Math.max(photo.naturalWidth,photo.naturalHeight);
      const scale = Math.min(preferLineDetail ? 1.5 : 1,4200 / longestSide);
      draft.width = Math.max(1,Math.round(photo.naturalWidth * scale));
      draft.height = Math.max(1,Math.round(photo.naturalHeight * scale));
      const context = draft.getContext('2d');
      context.fillStyle = 'white';
      context.fillRect(0,0,draft.width,draft.height);
      context.drawImage(photo,0,0,draft.width,draft.height);
    }
    let image = draft;
    for (let attempt=0;attempt<3;attempt++) {
      if (preferLineDetail) {
        const lossless = image.toDataURL('image/png');
        if (lossless.length<=2100000) return lossless;
      }
      for (const quality of [.91,.8,.67]) {
        const encoded=image.toDataURL('image/jpeg',quality);
        if(encoded.length<=2100000)return encoded;
      }
      const smaller=document.createElement('canvas');
      smaller.width=Math.max(1,Math.round(image.width*.8));
      smaller.height=Math.max(1,Math.round(image.height*.8));
      smaller.getContext('2d').drawImage(image,0,0,smaller.width,smaller.height);
      image=smaller;
    }
    throw Error('这一页的图像过大，请裁切到密集谱段后再识别。');
  }

  recognitionButton.addEventListener('click', async () => {
    if (recognitionRequest || !source || source.type === 'xml') return;
    const item = source;
    const selectedPage = pageNumber;
    const controller = new AbortController();
    recognitionRequest = controller;
    recognitionButton.disabled = true;
    recognitionStatus('正在识别第 '+selectedPage+' 页…');
    const format = el('scoreRecognitionType').value;
    try {
      const encoded = await recognitionImage(item,selectedPage,format!=='staff');
      if (controller.signal.aborted) return;
      const response = await fetch('/api/score/recognize',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({format,image:encoded}),
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(87000)])});
      const result = await response.json();
      if (response.status === 401) throw Error('请先登录 Melohum，再识别乐谱。');
      if (!response.ok) throw Error(result.error || '识谱暂时失败，请重试。');
      if (controller.signal.aborted) return;
      const name = item.file.name.replace(/\.[^.]+$/,'') + '-p' + selectedPage + '-draft.musicxml';
      const previous = readDigitalSnapshot();
      if (!await showDigital(result.musicxml,name,'',null,false,{previewTempo:100,preserveHistory:true})) throw Error('识别已完成，但草稿无法排版。请换一张图后重试。');
      if (controller.signal.aborted) return;
      rememberDigitalEdit(previous);
      recognitionStatus('已生成第 '+selectedPage+' 页的'+(result.kind === 'numbered' ? '简谱' : '五线谱')+'识别草稿，请校对。');
      recognitionNotes.replaceChildren(...result.warnings.map(warning => {
        const item = document.createElement('li');
        item.textContent = warning;
        return item;
      }));
      recognitionNotes.hidden = !result.warnings.length;
    } catch (error) {
      if (!controller.signal.aborted) recognitionStatus(error.name === 'TimeoutError' ? '识谱超时，请裁切成更小的区域后重试。' : error.message, true);
    } finally {
      if (recognitionRequest === controller) {
        recognitionRequest = null;
        recognitionButton.disabled = false;
      }
    }
  });

  function status(message, error = false) {
    const output = el('scoreStatus');
    output.hidden = !message;
    output.textContent = message;
    output.toggleAttribute('data-error', error);
  }

  function importedMusicXml(title, {groups,bpm,meter,key,changes=[]}) {
    const signatures = MeldScoreWriter.keySignatures;
    const fifths = key && signatures.find(entry=>entry.mode==='major' && entry.name===key.key)?.fifths;
    const keySignature = signatures.find(entry=>entry.fifths===fifths && entry.mode===key?.scale) || signatures[7];
    const [beats,unit] = meter;
    let result;
    let longestPart;
    for (const [index,group] of groups.entries()) {
      const partWriter = MeldScoreWriter.create();
      if (!partWriter.configure(beats,unit,120)) throw Error('该拍号暂无法导入谱面。');
      const notes = group.notes.map(note=>({...note,start:note.startBeat*500,end:note.endBeat*500}));
      if (!partWriter.record('right',notes)) throw Error('排谱超过 128 小节，请先拆成较短的片段。');
      const doc = new DOMParser().parseFromString(partWriter.musicXml(title,{
        key:keySignature,instrumentName:group.name,singleStaff:true,
      }),'application/xml');
      result ||= doc;
      const definition = doc.querySelector('score-part');
      const part = doc.querySelector('part');
      const id = 'P'+(index+1);
      for (const element of [definition,part]) element.setAttribute('id',id);
      for (const element of definition.querySelectorAll('score-instrument,midi-instrument')) element.setAttribute('id',id+'-I1');
      definition.querySelector('midi-program').textContent = (group.program ?? 0)+1;
      definition.querySelector('midi-channel').textContent = (group.channel ?? 0)+1;
      for (const node of part.querySelectorAll('direction')) node.remove();
      if (result !== doc) {
        result.querySelector('part-list').append(definition);
        result.documentElement.append(part);
      }
      if (!longestPart || part.childElementCount > longestPart.childElementCount) longestPart=part;
    }
    const ticksPerBar = beats*32/unit;
    const tempoChanges = [{beat:0,bpm},...changes.filter(entry=>entry.beat>0)];
    for (const change of tempoChanges) {
      const ticks = Math.round(change.beat*8);
      const bar = longestPart.children[Math.floor(ticks/ticksPerBar)];
      if (!bar) continue;
      const direction = result.createElement('direction');
      const offset = result.createElement('offset');
      offset.textContent = ticks%ticksPerBar;
      const sound = result.createElement('sound');
      sound.setAttribute('tempo',String(change.bpm));
      direction.append(offset,sound);
      bar.insertBefore(direction,bar.querySelector('note'));
    }
    return new XMLSerializer().serializeToString(result);
  }

  el('scoreAudioRecognize').addEventListener('click',async()=>{
    if (source?.type!=='audio' || audioRecognition) return;
    const bpm = Number(el('scoreAudioBpm').value);
    if (!Number.isInteger(bpm) || bpm < 30 || bpm > 300) {status('请输入 30–300 BPM 的排谱速度。',true);return;}
    const item = source;
    const controller = new AbortController();
    audioRecognition = controller;
    el('scoreAudioRecognize').disabled = true;
    const current = () => item===source && !controller.signal.aborted;
    originalAudio.pause();
    status('正在读取音频…');
    try {
      const audio = await decodeStudioUpload(getAudioContext(false),item.file,false);
      if (!current()) return;
      const duration = Math.min(45,audio.duration);
      if (duration < .25) throw Error('请使用至少 0.25 秒的录音。');
      status('正在加载音符识别模型…');
      const result = await transcribeLocalMix(audio,duration,el('scoreAudioMode').value==='quick',controller.signal,({progress})=>{
        if (current()) status('正在识别音符 · '+progress+'%');
      });
      if (!current()) return;
      const groups = result.groups.map(group=>({...group,notes:group.notes.map(note=>({
        ...note,startBeat:note.start*bpm/60,endBeat:(note.start+note.duration)*bpm/60,
      }))}));
      item.raw = importedMusicXml(item.file.name.replace(/\.[^.]+$/,''),{groups,bpm,meter:[4,4]});
      if (await showDigital(item.raw,item.file.name) && current()) {
        status('已识别 '+result.count+' 个音符'+(audio.duration>45?'（前 45 秒）':'')+'。按 '+bpm+' BPM 和 4/4 排谱，调号、拍号待校对。');
      }
    } catch(error) {
      if (current()) status(error.message || '音频音符识别失败。',true);
    } finally {
      if (audioRecognition===controller) {
        audioRecognition = null;
        el('scoreAudioRecognize').disabled = false;
      }
    }
  });

  async function loadSource(file) {
    const extension = file.name.split('.').at(-1).toLowerCase();
    const type = Object.hasOwn(formats, extension) ? formats[extension] : null;
    if (!type) throw Error('请选择图片、PDF、MusicXML、MIDI、MP3、WAV 或 M4A 文件。');
    if (!file.size || file.size > maxBytes) throw Error('文件不能为空，大小须在 25 MB 以内。');
    const bytes = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
    const next = {file, type, pages:1, details:[]};
    if (type === 'midi') {
      if (file.size>2*1024*1024 || new TextDecoder().decode(bytes.slice(0,4))!=='MThd') throw Error('请选择有效的 MIDI 文件（最多 2 MiB）。');
      const {readScoreMidi} = await import('./smart-score-data.mjs');
      const data = readScoreMidi(await file.arrayBuffer());
      next.raw = importedMusicXml(file.name.replace(/\.[^.]+$/,''),data);
      next.details = [['音轨',String(data.groups.length)]];
      next.message = '已导入 '+data.groups.length+' 条有音高的 MIDI 音轨。谱面按 1/32 音符网格量化。'+data.warnings.join('');
    } else if (type === 'audio') {
      const ascii = (start,end) => String.fromCharCode(...bytes.subarray(start,end));
      const valid = {
        mp3:ascii(0,3)==='ID3' || (bytes[0]===255 && (bytes[1]&224)===224),
        wav:['RIFF','RF64','RIFX'].includes(ascii(0,4)) && ascii(8,12)==='WAVE',
        m4a:ascii(4,8)==='ftyp',
      };
      if (!valid[extension]) throw Error('文件内容与 '+extension.toUpperCase()+' 格式不匹配。');
    } else if (type === 'image') {
      const signature = extension === 'png' ? [137,80,78,71,13,10,26,10] : [255,216,255];
      if (!signature.every((value, index) => bytes[index] === value)) throw Error('图片内容与文件扩展名不匹配。');
      next.url = URL.createObjectURL(file);
      try {
        const probe = new Image();
        probe.src = next.url;
        await probe.decode();
        next.width = probe.naturalWidth;
        if (!next.width || next.width * probe.naturalHeight > 32_000_000) throw Error('图片尺寸过大。');
        next.details = [['尺寸', `${next.width} × ${probe.naturalHeight} px`]];
      } catch (error) {
        URL.revokeObjectURL(next.url);
        throw Error(error.message === '图片尺寸过大。' ? error.message : '图片已损坏或无法读取。');
      }
    } else if (type === 'pdf') {
      if (!new TextDecoder().decode(bytes).includes('%PDF-')) throw Error('文件内容不是 PDF。');
      const pdf = await import(pdfRoot + 'pdf.min.mjs');
      const assets = new URL(pdfRoot, document.baseURI).href;
      pdf.GlobalWorkerOptions.workerSrc = assets + 'pdf.worker.min.mjs';
      const loading = pdf.getDocument({
        data:await file.arrayBuffer(), cMapUrl:assets+'cmaps/', cMapPacked:true,
        standardFontDataUrl:assets+'standard_fonts/', wasmUrl:assets+'wasm/', iccUrl:assets+'iccs/',
        enableXfa:false, maxImageSize:32_000_000, canvasMaxAreaInBytes:32_000_000,
      });
      next.loading = loading;
      try {
        next.pdf = await loading.promise;
        next.pages = next.pdf.numPages;
        await next.pdf.getPage(1);
      } catch (error) {
        await loading.destroy().catch(() => {});
        throw Error(error.name === 'PasswordException' ? '请先解锁 PDF，再打开乐谱。' : 'PDF 已损坏或无法读取。');
      }
    } else {
      const raw = await file.text();
      if (/<!ENTITY\b/i.test(raw)) throw Error('MusicXML 含有不支持的实体声明。');
      const doc = new DOMParser().parseFromString(raw, 'application/xml');
      const root = doc.documentElement;
      if (!['score-partwise','score-timewise'].includes(root?.localName) ||
          doc.querySelector('parsererror') || !root.querySelector('part,measure')) {
        throw Error('请选择内容完整的 MusicXML 乐谱。');
      }
      const title = root.querySelector('work-title,movement-title')?.textContent?.trim();
      if (title) next.details.push(['谱名',title.slice(0,160)]);
      const parts = root.querySelectorAll('part-list > score-part').length;
      if (parts) next.details.push(['声部',String(parts)]);
      next.raw = raw;
    }
    next.url ||= URL.createObjectURL(file);
    return next;
  }

  function dispose(item) {
    if (!item) return;
    URL.revokeObjectURL(item.url);
    item.loading?.destroy().catch(() => {});
  }

  function info() {
    const data = [['文件名',source.file.name],['格式',source.type === 'xml' ? 'MusicXML' : source.file.name.split('.').at(-1).toUpperCase()],
      ['大小',`${(source.file.size / 1024).toFixed(1)} KB`],...source.details];
    if (source.type === 'pdf') data.push(['页数',String(source.pages)]);
    const list = el('scoreInfo');
    list.replaceChildren(...data.flatMap(([key,value]) => {
      const term = document.createElement('dt'), description = document.createElement('dd');
      term.textContent = key;
      description.textContent = value;
      return [term,description];
    }));
    list.hidden = false;
    el('scoreFileInfo').hidden = false;
    download.href = source.url;
    download.download = source.file.name;
    download.hidden = false;
  }

  async function draw() {
    if (!source) return;
    const item = source;
    const selectedPage = pageNumber;
    const fitWidth = viewport.clientWidth - 24;
    if (fitWidth <= 0) return;
    const ticket = ++drawingId;
    renderTask?.cancel();
    renderTask = null;
    el('scorePageNumber').textContent = `${selectedPage} / ${item.pages}`;
    el('scorePrevious').disabled = selectedPage <= 1;
    el('scoreNext').disabled = selectedPage >= item.pages;
    el('scoreZoomOut').disabled = zoom <= .5;
    el('scoreZoomIn').disabled = zoom >= 3;
    el('scoreFit').textContent = zoom === 1 ? '适应窗口' : `${Math.round(zoom*100)}%`;
    if (item.type === 'image') {
      image.style.width = Math.round(Math.min(item.width, fitWidth) * zoom) + 'px';
      return;
    }
    if (item.type !== 'pdf') return;
    try {
      const page = await item.pdf.getPage(selectedPage);
      if (ticket !== drawingId) return;
      const base = page.getViewport({scale:1});
      const width = fitWidth * zoom;
      const height = width * base.height / base.width;
      const pixelRatio = Math.min(devicePixelRatio || 1, Math.sqrt(5_000_000 / (width*height)), 8192/Math.max(width,height));
      const sheet = page.getViewport({scale:width*pixelRatio/base.width});
      const draft = document.createElement('canvas');
      draft.width = Math.max(1, Math.ceil(sheet.width));
      draft.height = Math.max(1, Math.ceil(sheet.height));
      // Use the static page compositor instead of depending on animation frames.
      renderTask = page.render({canvas:draft, viewport:sheet, intent:'print'});
      await renderTask.promise;
      if (ticket !== drawingId) return;
      canvas.width = draft.width;
      canvas.height = draft.height;
      canvas.style.width = Math.round(width) + 'px';
      canvas.getContext('2d').drawImage(draft,0,0);
      canvas.hidden = false;
      renderTask = null;
    } catch (error) {
      if (ticket === drawingId && error.name !== 'RenderingCancelledException') status('这一页无法预览，可以翻页或下载原文件。',true);
    }
  }

  const attach = el('scoreXmlAttachment');
  el('scoreAttach').addEventListener('click', () => attach.click());
  attach.addEventListener('change', async () => {
    const file = attach.files[0];
    attach.value = '';
    if (!file || !['image','pdf'].includes(source?.type)) return;
    const original = source;
    try {
      if (!/\.(?:musicxml|xml)$/i.test(file.name)) throw Error('请选择 MusicXML 文件。');
      const digital = await loadSource(file);
      dispose(digital);
      if (original === source) {
        resetRecognition();
        await showDigital(digital.raw, file.name);
      }
    } catch (error) {
      if (original === source) status(error.message, true);
    }
  });
  el('scoreOpen').addEventListener('click',() => fileInput.click());
  el('scoreOpenAudio').addEventListener('click',() => audioInput.click());
  for (const input of [fileInput,audioInput]) input.addEventListener('change',async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    if (input===audioInput && !/\.(mp3|wav|m4a)$/i.test(file.name)) {
      status('请选择 MP3、WAV 或 M4A 音频文件。',true);
      return;
    }
    audioRecognition?.abort();
    const ticket = ++loadId;
    status(input===audioInput ? '正在导入音频…' : '正在打开文件…');
    try {
      const next = await loadSource(file);
      if (ticket !== loadId) { dispose(next); return; }
      drawingId++;
      renderTask?.cancel();
      renderTask = null;
      dispose(source);
      source = next;
      if (writing) setWriting(false);
      previousDigital = null;
      resetRecognition();
      const visual = ['image','pdf'].includes(source.type);
      el('scoreRecognition').hidden = !visual;
      el('scoreAudioImport').hidden = source.type !== 'audio';
      pageNumber = zoom = 1;
      viewport.scrollTop = viewport.scrollLeft = 0;
      el('scoreEmpty').hidden = source.type !== 'midi';
      el('scoreEmpty').textContent = '原始 MIDI 可从文件信息中下载。';
      el('scoreTools').hidden = !visual;
      el('scorePrevious').hidden = el('scoreNext').hidden = el('scorePageNumber').hidden = source.type !== 'pdf';
      image.hidden = source.type !== 'image';
      if (image.hidden) image.removeAttribute('src');
      else image.src = source.url;
      canvas.hidden = true;
      canvas.width = canvas.height = 1;
      xmlPreview.hidden = source.type !== 'xml';
      xmlPreview.textContent = source.raw?.slice(0,xmlPreviewLimit) || '';
      originalAudio.pause();
      originalAudio.hidden = source.type !== 'audio';
      if (originalAudio.hidden) originalAudio.removeAttribute('src');
      else originalAudio.src = source.url;
      info();
      el('scoreAttach').hidden = !visual;
      showDigital(source.raw, source.file.name);
      status(source.message || (source.type==='xml' && source.raw.length>xmlPreviewLimit ? '原文预览已截短，可下载完整原文件。' : ''));
      await draw();
    } catch (error) {
      if (ticket === loadId) status(error.message || '无法打开此文件。',true);
    }
  });
  for (const [id, change] of [['scorePrevious',-1],['scoreNext',1]]) el(id).addEventListener('click',() => {
    if (recognitionRequest) resetRecognition();
    pageNumber = Math.min(source.pages, Math.max(1,pageNumber+change));
    viewport.scrollTop = 0;
    canvas.hidden = true;
    status('');
    draw();
  });
  for (const [id, change] of [['scoreZoomOut',-.25],['scoreFit',0],['scoreZoomIn',.25]]) el(id).addEventListener('click',() => {
    zoom = change ? Math.min(3,Math.max(.5,zoom+change)) : 1;
    draw();
  });
  function applyNotationZoom() {
    notation.style.setProperty('--score-view-width',notation.clientWidth + 'px');
    notation.style.setProperty('--score-view-zoom',String(notationZoom));
    el('scoreNotationFit').textContent = notationZoom === 1 ? '适应窗口' : Math.round(notationZoom*100) + '%';
    el('scoreNotationZoomIn').disabled = notationZoom >= 3;
    el('scoreNotationZoomOut').disabled = notationZoom <= .5;
  }

  for (const [id, delta] of [['scoreNotationZoomOut',-.25],['scoreNotationFit',0],['scoreNotationZoomIn',.25]]) {
    el(id).addEventListener('click',() => {
      if (notation.hidden) return;
      const previous = notationZoom;
      notationZoom = delta ? Math.min(3,Math.max(.5,previous+delta)) : 1;
      const left = notation.scrollLeft * notationZoom / previous;
      const top = notation.scrollTop * notationZoom / previous;
      applyNotationZoom();
      notation.scrollTo(delta ? left : 0,delta ? top : 0);
    });
  }

  for (const [panel, button] of [[viewport,el('scoreOriginalPan')],[notation,el('scoreNotationPan')]]) {
    let drag;
    button.addEventListener('click',() => {
      const active = panel.toggleAttribute('data-score-pan');
      button.setAttribute('aria-pressed',String(active));
    });
    panel.addEventListener('pointerdown',event => {
      if (!panel.hasAttribute('data-score-pan') || event.button !== 0 || drag) return;
      const rect = panel.getBoundingClientRect();
      if (event.clientX >= rect.left + panel.clientWidth || event.clientY >= rect.top + panel.clientHeight ||
          event.target.closest('button,input,a,select')) return;
      drag = {id:event.pointerId,x:event.clientX,y:event.clientY,left:panel.scrollLeft,top:panel.scrollTop};
      panel.setPointerCapture(event.pointerId);
      panel.setAttribute('data-score-dragging','');
      event.preventDefault();
    });
    panel.addEventListener('pointermove',event => {
      if (drag?.id !== event.pointerId) return;
      panel.scrollTo(drag.left + drag.x - event.clientX,drag.top + drag.y - event.clientY);
    });
    panel.addEventListener('lostpointercapture',event => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      panel.removeAttribute('data-score-dragging');
    });
  }
  let notationWidth = 0;
  let notationResizeTimer;
  new ResizeObserver(() => {
    clearTimeout(notationResizeTimer);
    if (!notation.clientWidth || notationWidth === notation.clientWidth) return;
    notationResizeTimer=setTimeout(()=>{
      if(!notation.clientWidth)return;
      applyNotationZoom();
      notationWidth=notation.clientWidth;
      renderer?.render();
      if(playback)moveCursor(position,true);
    },100);
  }).observe(notation);
  new ResizeObserver(() => {
    const width = viewport.clientWidth;
    if (width === lastWidth) return;
    lastWidth = width;
    if (width) draw();
  }).observe(viewport);
})();
