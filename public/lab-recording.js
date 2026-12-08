let labRecording = null;
const labRecordingOwner = () => cloudSession?.user?.id ?? null;

function stopLabRecording() {
  if (labRecording?.recorder.state === "recording") {
    document.getElementById("labRecordButton").disabled=true;
    labRecording.recorder.stop();
  }
}

function labKeyboardDestination(take) {
  return take && take === labRecording && take.recorder.state === "recording" ? take.input : labOutput;
}

function recordLabKeyboardNote(take, midi, velocity, when, duration) {
  if (!take || take !== labRecording || take.recorder.state !== "recording") return;
  const note = {midi, velocity, start: Math.max(0, when - take.start), duration};
  take.notes.push(note);
  return releasedAt => { note.duration = Math.max(.01, releasedAt - when); };
}

let labRecordingActions;

function setupLabRecording() {
  const button = document.getElementById("labRecordButton");
  const save = document.getElementById("labSaveRecording");
  const download = document.getElementById("labDownloadRecording");
  const discard = document.getElementById("labDiscardRecording");
  const midiDownload = document.getElementById("labDownloadMidi");
  const nameField = document.getElementById("labRecordingNameField");
  const nameInput = document.getElementById("labRecordingName");
  const player = document.getElementById("labRecordingPlayer");
  const status = document.getElementById("labRecordingStatus");
  let finished = null;
  let previewURL = null;
  let saving = false;

  function releasePreview(){
    player.pause();
    player.removeAttribute("src");
    download.removeAttribute("href");
    if(previewURL)URL.revokeObjectURL(previewURL);
    previewURL=null;
    finished=null;
    for(const element of [player,download,midiDownload,save,nameField,discard])element.hidden=true;
  }

  function discardRecording() {
    if(saving||!finished)return;
    if(!finished.materialId&&!window.confirm("清除这段尚未入库的录音预览？"))return;
    releasePreview();
    status.textContent="已清除录音预览";
  }

  const recordingName = take => nameInput.value.trim() || take.defaultName;
  const fileName = take => recordingName(take).replace(/[<>:"/\\|?*]/g, "-").replace(/[. ]+$/, "") || "Melohum-即兴录音";
  const updateDownloads = () => {
    if (!finished) return;
    download.download = fileName(finished) + "." + finished.extension;
    save.textContent = finished.materialId ? "保存新名称" : "保存到编曲素材库";
    save.hidden = Boolean(finished.materialId && finished.savedName === recordingName(finished));
  };
  function downloadMidi() {
    const take = finished;
    if (!take?.notes.length) return;
    const {instrument, bpm, notes} = take;
    const track = {name: recordingName(take), instrument: instrument.id,
      instrumentBase: instrument.baseInstrument || instrument.id, notes, volume: 100};
    const blob = createArrangementMidi({tracks: [track], bpm, baseBpm: bpm});
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url;
    link.download = fileName(take) + ".mid";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function toggleRecording() {
    if (labRecording) {
      stopLabRecording();
      return;
    }
    if(saving)return;
    if(finished&&!finished.materialId&&!window.confirm("开始新录音会清除当前未入库的录音预览。若要保留，请先下载或保存。继续录音？"))return;
    const owner=labRecordingOwner();
    button.disabled = true;
    let destination;
    let input;
    try {
      if (typeof MediaRecorder === "undefined") throw new Error("此浏览器不支持录制实验室音频");
      player.pause();
      const context = ensureLabEngine();
      if (context.state !== "running" && !(await resumePlaybackAudio(context))) return;
      if (state.currentView !== "lab" || owner !== labRecordingOwner()) return;
      input = context.createGain();
      destination = context.createMediaStreamDestination();
      const mimeType = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"]
        .find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(destination.stream, mimeType ? {mimeType} : undefined);
      const chunks = [];
      const start = context.currentTime;
      const take = {recorder, input, start, notes: [], bpm: arrangement.bpm};
      const instrument = getInstrumentDefinition(labState.instrument);
      const params = {...labState.params};
      let timer;
      let failure = null;

      recorder.addEventListener("dataavailable", event => {
        if (event.data.size) chunks.push(event.data);
      });
      recorder.addEventListener("error", event => { failure = event.error || new Error("录音中断"); });
      recorder.addEventListener("stop", () => {
        clearTimeout(timer);
        input.disconnect();
        destination.stream.getTracks().forEach(track => track.stop());
        labRecording = null;
        button.disabled=false;
        button.textContent = "开始录音";
        button.setAttribute("aria-pressed", "false");

        const blob = new Blob(chunks, {type: recorder.mimeType || chunks[0]?.type});
        if (failure || !blob.size) {
          status.textContent = failure?.message || "没有录到音频，可以重新录制";
          return;
        }
        previewURL = URL.createObjectURL(blob);
        const duration = Math.max(.01, context.currentTime - start);
        const nextByPitch = new Map();
        const notes = take.notes.filter(note => note.start < duration).sort((a, b) => b.start - a.start).map(note => {
          const end = Math.min(duration, nextByPitch.get(note.midi) ?? duration, note.start + note.duration);
          nextByPitch.set(note.midi, note.start);
          return {...note, duration: Math.max(.01, end - note.start)};
        }).reverse();
        const defaultName = ("实验室即兴 · " + new Date().toLocaleString("zh-CN")).slice(0, 60);
        const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
        finished = {blob, duration, instrument, params, owner, defaultName, extension, notes, bpm: take.bpm};
        nameInput.value = defaultName;
        nameField.hidden = false;
        player.src = previewURL;
        player.hidden = false;
        download.href = previewURL;
        download.hidden = false;
        discard.hidden = false;
        midiDownload.hidden = !notes.length;
        updateDownloads();
        if(owner!==labRecordingOwner()){status.textContent="账户已切换。请下载或清除这段录音，也可以切回原账户保存。";return;}
        status.textContent = notes.length ? `录音完成，已记录 ${notes.length} 个 MIDI 音符` : "录音完成，本次没有弹奏键盘音符";
      });

      input.connect(labOutput);
      input.connect(destination);
      recorder.start(1000);
      releasePreview();
      labRecording = take;
      timer = setTimeout(stopLabRecording, 10 * 60 * 1000);
      button.textContent = "停止录音";
      button.setAttribute("aria-pressed", "true");
      status.textContent = "正在录制键盘，单次最多 10 分钟";
    } catch (error) {
      if (destination) {
        try { input.disconnect(destination); } catch {}
        destination.stream.getTracks().forEach(track => track.stop());
      }
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }

  async function saveRecording() {
    const take = finished;
    if (!take || saving) return;
    if (labRecordingOwner() !== take.owner) {
      status.textContent = "账户已变更，请下载此录音，或切回开始录音时的账户";
      return;
    }
    saving = save.disabled = true;
    const name = recordingName(take);
    try {
      if (take.materialId) {
        const material = await materialRead("materials", take.materialId);
        if (labRecordingOwner() !== take.owner) throw new Error("账户已切换，请重新保存");
        if (!material || material.deletedAt) throw new Error("这段素材已移出素材库");
        await putMaterialRecord(MeldMaterialCore.validate({...material, name}),null,{expectedOwner:take.owner});
        take.savedName = name;
        await refreshMaterialLibrary();
        if (take === finished) status.textContent = "录音名称已更新";
        return;
      }
      const {blob, instrument, params} = take;
      const context = getAudioContext(false);
      const buffer = await context.decodeAudioData(await blob.arrayBuffer()).catch(() => null);
      const id = makeId("audio");
      const audio = {id, duration: buffer?.duration || take.duration, mime: blob.type,
        size: blob.size, peaks: buffer ? audioPeaks(buffer) : [], sha256: await audioDigest(blob)};
      const material = MeldMaterialCore.validate({
        id: makeId("material"), name,
        bpm: take.bpm, instrument: instrument.id, instrumentBase: instrument.baseInstrument || instrument.id,
        instrumentName: instrument.name.slice(0,60), instrumentPatch: params, notes: take.notes, audio,
        createdAt: Date.now(),
      });
      if (labRecordingOwner() !== take.owner) throw new Error("账户已切换，请重新保存");
      await putMaterialRecord(material,{...audio,blob},{expectedOwner:take.owner});
      take.materialId = material.id;
      take.savedName = name;
      await refreshMaterialLibrary();
      if (take === finished) {
        status.textContent = take.notes.length ? "已保存，可在编曲素材库载入原声或可编辑音符" : "已保存，可在编曲素材库载入原声";
      }
    } catch (error) {
      if (take === finished) status.textContent = "保存失败：" + error.message;
    } finally {
      saving = save.disabled = false;
      updateDownloads();
    }
  }
  labRecordingActions = {discardRecording, updateDownloads, downloadMidi, toggleRecording, saveRecording};
}
