import { usePitchEvents } from '../editor-input-events';
import { WorkspacePanel } from "../workspace-location";
import { StudioAudioDevice,StudioLevelMeter,StudioProcessingSteps,StudioText,useStudioCapture } from "../studio-capture-view";

export function StudioPage() {
  return <WorkspacePanel page="studio" className="production-workspace" aria-label="创作台"><StudioContent /></WorkspacePanel>;
}

export function StudioContent() {
  usePitchEvents();
  const instrument=useStudioCapture(state=>state.instrumentName);
  const instrumentEmpty=useStudioCapture(state=>state.instrumentEmpty);
  const sampleVisible=useStudioCapture(state=>state.sampleVisible);
  const creditUrl=useStudioCapture(state=>state.sampleCreditUrl);
  const credit=useStudioCapture(state=>state.sampleCredit);
  const info=useStudioCapture(state=>state.sampleInfo);
  const recording=useStudioCapture(state=>state.captureRecording);
  const live=useStudioCapture(state=>state.liveVisible);
  const source=useStudioCapture(state=>state.sourceVisible);
  const ready=useStudioCapture(state=>state.analysisReady);
  const editingPitch=useStudioCapture(state=>state.editingPitch);
  const draggingPitch=useStudioCapture(state=>state.draggingPitch);
  const drawingPitch=useStudioCapture(state=>state.drawingPitch);
  const harmonyVisible=useStudioCapture(state=>state.harmonyVisible);
  const empty=useStudioCapture(state=>state.canvasEmpty);
  return (
    <>
      <section className="page-heading">
        <div className="heading-copy">
          <h1>创作台</h1>
          <p className="lede">
            录制或导入音频，编辑识别出的旋律，再试听或继续编曲。
          </p>
        </div>

        <div className="studio-heading-actions">
          <span data-audio-control="studioOpenAssistant" style={{display:"contents"}} />
        <span data-audio-control="keySummary" style={{display:"contents"}} />
        </div>
      </section>

      <section className="studio-deck" aria-label="哼唱编曲工作台">
      <aside className="track-rail">
        <div className="rail-heading">
          <span>主奏音色</span>
        </div>
        <span data-audio-control="studioOpenInstruments" style={{display:"contents"}} />
      </aside>

      <section className="main-stage">
        <header className="stage-header">
          <div className="take-info">
            <span className={`live-status${recording?" is-recording":""}`}><i></i><StudioText field="stageStateText" /></span>
            <span className="take-divider"></span>
            <StudioText field="stageDetail" />
          </div>
          <div className="view-switch" aria-label="可视化视图">
            <span data-audio-control="pitchViewBtn" style={{display:"contents"}} />
            <span data-audio-control="waveViewBtn" style={{display:"contents"}} />
          </div>
          <span data-audio-control="scaleSnapBtn" style={{display:"contents"}} />
        </header>

        <div className={"canvas-scale-rail"+(harmonyVisible?" visible":"")} id="canvasScaleRail" role="group" aria-label="试听调内和弦"></div>
        <div className="visualizer-wrap">
          <canvas id="melodyCanvas" tabIndex={0} aria-label="旋律音高与波形可视化，可拖动音符调整音高"></canvas>
          <div className={"note-handles"+(drawingPitch?" drawing":"")+(draggingPitch?" dragging":"")} id="noteHandles" role="group" aria-label="音符音高调节手柄" hidden={!editingPitch}></div>
          <div className={`canvas-empty${empty?"":" hidden"}`} id="canvasEmpty">
            <span className="empty-orbit" aria-hidden="true">
              <i></i><i></i><i></i>
              <svg viewBox="0 0 28 28">
                <path d="M11 5v11.2a4.2 4.2 0 1 0 2 3.6V9l8-2v8.2a4.2 4.2 0 1 0 2 3.6V3l-12 2Z" />
              </svg>
            </span>
            <strong>轻哼一段旋律</strong>
            <p>点击右侧录音，或载入一段示例开始</p>
            <span data-audio-control="demoBtn" style={{display:"contents"}} />
            <span data-audio-control="startBlankBtn" style={{display:"contents"}} />
          </div>

          <div className={`live-note${live?" visible":""}`} id="liveNote" aria-live="polite">
            <StudioText className="note-name" field="noteName" />
            <StudioText className="note-octave" field="noteOctave" />
            <StudioText className="note-cents" field="noteCents" />
          </div>

          <div className="scale-legend">
            <span><i className="legend-dot detected"></i> 已吸附音符</span>
            <span><i className="legend-dot scale"></i> 当前音阶</span>
          </div>
        </div>

        <div className="pitch-editor" id="pitchEditor" role="group" aria-label="音符编辑器" hidden={!editingPitch}>
          <div id="studioInspectorHost" style={{display:"contents"}}></div>
          <small>切换主音或调式只更新音阶与吸附，已写音符不变。上下跟手拖动，松手落在当前调式内；↑ ↓ 按调内音移动。默认时间连续，勾选节拍吸附后才按网格调整。左右拖动移时间 · 右侧 ↔ 改时长 · 双击空白加音符 · Delete 删除 · Ctrl/⌘ Z 撤销。允许重叠与和弦。</small>
        </div>

        <div data-audio-control="rhythmReview" style={{display:"contents"}} />
        <section className="grand-piano-panel" id="grandPianoPanel" hidden={!sampleVisible} aria-label="真实乐器采样试听">
          <div><small>REAL INSTRUMENT / SAMPLES</small><StudioText tag="strong" field="sampleTitle" /><output id="grandPianoStatus" aria-live="polite">{info}</output><StudioText field="sampleDetail" /><a id="sampleInstrumentCredit" href={creditUrl} target="_blank" rel="noopener">{credit}</a></div><span data-audio-control="grandPianoAuditionBtn" style={{display:"contents"}} />
        </section>
        <div className="timeline-strip" aria-hidden="true">
          <span>00:00</span>
          <div className="timeline-ticks"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <StudioText field="durationLabel" />
        </div>

        <footer className="transport">
          <div className="transport-left">
            <span data-audio-control="playBtn" style={{display:"contents"}} />
            <div className="play-copy">
              <StudioText field="playLabel" />
              <StudioText tag="small" field="playSubLabel" />
            </div>
          </div>

          <label className="tempo-control">
            <span>速度</span>
            <span data-audio-control="tempoInput" style={{display:"contents"}} />
            <small>BPM</small>
          </label>

          <div className="transport-actions">
            <span data-audio-control="loopBtn" style={{display:"contents"}} />
            <span data-audio-control="metronomeBtn" style={{display:"contents"}} />
          </div>
        </footer>
      </section>

      <aside className="capture-panel">
        <div className="capture-heading">
          <div>
            <span>录音与导入</span>
          </div>
          <span className="privacy-badge">本地处理</span>
        </div>

        <div className="external-input-controls">
          <label>录音输入<StudioAudioDevice /></label>
          <span data-audio-control="studioRefreshInputs" style={{display:"contents"}} />
          <label><input id="studioRawRecording" type="checkbox" /> 仅录原声</label>
          <label title="部分移动设备会自行处理降噪"><input id="studioNoiseSuppression" type="checkbox" /> 麦克风降噪</label>
          <label title="部分移动设备会自行处理回声"><input id="studioEchoCancellation" type="checkbox" /> 回声消除</label>
        </div>
        <div className={`record-zone${recording?" is-recording":""}`}>
          <div className="record-rings" aria-hidden="true"></div>
          <span data-audio-control="recordBtn" style={{display:"contents"}} />
          <StudioText tag="strong" field="recordLabel" />
          <StudioText className="record-time" field="recordTime" />
        </div>

        <StudioLevelMeter />

        <div className="upload-separator"><span>或者</span></div>

        <span data-audio-control="uploadBtn" style={{display:"contents"}} />
        <span data-audio-control="audioInput" style={{display:"contents"}} />

        <div data-audio-control="studioRecognition" style={{display:"contents"}} />
        <div className={`source-player${source?" visible":""}`} id="sourcePlayer">
          <div className="source-player-head">
            <span className="source-file-icon">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6 2.5h5l3 3v12H6v-15Zm5 0v3h3M8.5 9v4.2a1.7 1.7 0 1 0 1 .9V8l3-.8v3.9a1.7 1.7 0 1 0 1 .9V5.5" />
              </svg>
            </span>
            <span className="source-file-copy">
              <StudioText tag="strong" field="sourceFileName" />
              <StudioText tag="small" field="sourceFileMeta" />
            </span>
            <span data-audio-control="sourcePlayBtn" style={{display:"contents"}} />
            <span data-audio-control="sourceDeleteBtn" style={{display:"contents"}} />
          </div>
          <audio id="sourceAudio" preload="metadata"></audio>
        </div>

        <section className="studio-material-save" aria-label="保存录音与旋律">
          <span data-audio-control="studioMaterialStatus" style={{display:"contents"}} />
          <label className="sr-only" htmlFor="materialNameInput">录音或旋律名称</label>
          <span data-audio-control="materialNameInput" style={{display:"contents"}} />
          <span data-audio-control="saveMaterialBtn" style={{display:"contents"}} />
          <span data-audio-control="downloadStudioAudio" style={{display:"contents"}} />
          <span data-audio-control="studioOpenLibraryBtn" style={{display:"contents"}} />
        </section>
        <span data-audio-control="studioSongTranscription" style={{display:"contents"}} />

        <StudioProcessingSteps />
      </aside>
      </section>

      <section className="lower-deck">
      <details className="instrument-shelf studio-instrument-drawer" id="studioInstrumentDrawer">
        <summary><strong>音色库</strong><small id="studioCurrentInstrument">{instrument}</small></summary>
        <label className="sr-only" htmlFor="studioInstrumentSearch">搜索音色</label>
        <span data-audio-control="studioInstrumentSearch" style={{display:"contents"}} />
        <div className="instrument-cards" id="instrumentCards"></div>
        <p id="studioInstrumentEmpty" hidden={!instrumentEmpty}>没有匹配的音色</p>
      </details>

      <aside className="analysis-panel" id="analysisPanel">
        <div className="analysis-topline">
          <span>MELODY ANALYSIS</span>
          <StudioText field="analysisStatus" className={`analysis-status${ready?" ready":""}`} />
        </div>
        <div className="key-display">
          <StudioText field="keyName" live="polite" />
          <div>
            <StudioText field="scaleName" tag="strong" />
            <StudioText field="keyFriendly" tag="small" />
          </div>
        </div>
        <div className="scale-notes" id="scaleNotes" role="group" aria-label="试听音阶单音">
          <span>—</span><span>—</span><span>—</span><span>—</span><span>—</span><span>—</span><span>—</span>
        </div>
        <div className="analysis-stats">
          <div><StudioText field="noteCount" tag="strong" /><span>音符</span></div>
          <div><StudioText field="rangeStat" tag="strong" /><span>音域</span></div>
          <div><StudioText field="confidenceStat" tag="strong" /><StudioText field="keyConfidenceLabel" /></div>
        </div>
        <div className="analysis-footer">
          <span>相近调性</span>
          <StudioText field="relatedKey" tag="strong" />
        </div>
      </aside>
      </section>
    </>
  );
}
