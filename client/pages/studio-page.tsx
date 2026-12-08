export function StudioPage() {
  return (
    <section className="view-panel production-workspace active" id="studioView" aria-label="创作台">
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
            <span className="live-status"><i></i><span id="stageStateText">准备录音</span></span>
            <span className="take-divider"></span>
            <span id="stageDetail">尚无旋律片段</span>
          </div>
          <div className="view-switch" aria-label="可视化视图">
            <span data-audio-control="pitchViewBtn" style={{display:"contents"}} />
            <span data-audio-control="waveViewBtn" style={{display:"contents"}} />
          </div>
          <span data-audio-control="scaleSnapBtn" style={{display:"contents"}} />
        </header>

        <div className="canvas-scale-rail" id="canvasScaleRail" role="group" aria-label="试听调内和弦"></div>
        <div className="visualizer-wrap">
          <canvas id="melodyCanvas" tabIndex={0} aria-label="旋律音高与波形可视化，可拖动音符调整音高"></canvas>
          <div className="note-handles" id="noteHandles" role="group" aria-label="音符音高调节手柄" hidden></div>
          <div className="canvas-empty" id="canvasEmpty">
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

          <div className="live-note" id="liveNote" aria-live="polite">
            <span className="note-name" id="noteName">—</span>
            <span className="note-octave" id="noteOctave"></span>
            <span className="note-cents" id="noteCents">等待音高</span>
          </div>

          <div className="scale-legend">
            <span><i className="legend-dot detected"></i> 已吸附音符</span>
            <span><i className="legend-dot scale"></i> 当前音阶</span>
          </div>
        </div>

        <div className="pitch-editor" id="pitchEditor" role="group" aria-label="音符编辑器">
          <div id="studioInspectorHost" style={{display:"contents"}}></div>
          <small>切换主音或调式只更新音阶与吸附，已写音符不变。上下跟手拖动，松手落在当前调式内；↑ ↓ 按调内音移动。默认时间连续，勾选节拍吸附后才按网格调整。左右拖动移时间 · 右侧 ↔ 改时长 · 双击空白加音符 · Delete 删除 · Ctrl/⌘ Z 撤销。允许重叠与和弦。</small>
        </div>

        <section id="rhythmReview" className="rhythm-review" aria-label="未定音高的节奏起音" hidden>
          <strong id="rhythmReviewSummary"></strong>
          <p>“嚓、咔”等闷音先保留节奏，不猜音高。选择音高后，点击标记加入可编辑旋律。</p>
          <label>为标记指定音高<select id="rhythmPitch" aria-label="为节奏标记指定音高"></select></label>
          <div id="rhythmHitList" className="rhythm-hit-list"></div>
        </section>
        <section className="grand-piano-panel" id="grandPianoPanel" aria-label="真实乐器采样试听">
          <div><small>REAL INSTRUMENT / SAMPLES</small><strong id="sampleInstrumentTitle">Grand Piano · 三角钢琴</strong><output id="grandPianoStatus" aria-live="polite">正在准备钢琴采样…</output><span id="sampleInstrumentDetail">真实琴槌起音、琴弦共鸣与自然余韵</span><a id="sampleInstrumentCredit" href="samples/grand-piano/ATTRIBUTION.txt" target="_blank" rel="noopener">采样：Alexander Holm / Salamander · CC BY 3.0</a></div><span data-audio-control="grandPianoAuditionBtn" style={{display:"contents"}} />
        </section>
        <div className="timeline-strip" aria-hidden="true">
          <span>00:00</span>
          <div className="timeline-ticks"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <span id="durationLabel">00:08</span>
        </div>

        <footer className="transport">
          <div className="transport-left">
            <span data-audio-control="playBtn" style={{display:"contents"}} />
            <div className="play-copy">
              <span id="playLabel">试听旋律</span>
              <small id="playSubLabel">先录入一段哼唱</small>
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
          <label>录音输入<select id="studioAudioInput"><option value="">系统默认输入</option></select></label>
          <span data-audio-control="studioRefreshInputs" style={{display:"contents"}} />
          <label><input id="studioRawRecording" type="checkbox" /> 仅录原声</label>
          <label title="部分移动设备会自行处理降噪"><input id="studioNoiseSuppression" type="checkbox" /> 麦克风降噪</label>
          <label title="部分移动设备会自行处理回声"><input id="studioEchoCancellation" type="checkbox" /> 回声消除</label>
        </div>
        <div className="record-zone">
          <div className="record-rings" aria-hidden="true"></div>
          <span data-audio-control="recordBtn" style={{display:"contents"}} />
          <strong id="recordLabel">点击开始哼唱</strong>
          <span className="record-time" id="recordTime">00:00.0</span>
        </div>

        <div className="level-meter" id="levelMeter" aria-hidden="true"></div>

        <div className="upload-separator"><span>或者</span></div>

        <span data-audio-control="uploadBtn" style={{display:"contents"}} />
        <span data-audio-control="audioInput" style={{display:"contents"}} />

        <section className="recognition-controls" aria-label="选择输入识别方式">
          <label>输入方式<span data-audio-control="recognitionMode" style={{display:"contents"}} /></label>
          <label id="recognitionInstrumentField" hidden>模仿对象（识别方式）<span data-audio-control="recognitionInstrument" style={{display:"contents"}} /></label>
          <label className="recognition-onset"><span data-audio-control="recognitionOnsetFirst" style={{display:"contents"}} /> 按每次发声识别（如 Bang）</label>
          <small>以第一个稳定音高为准，延音不拆分；连奏旋律可关闭。</small>
          <p id="recognitionHint">以连贯音高为主，保留自然延音与颤音。</p>
          <small>识别方式不改变回放音色；拨弦音节先识别节奏，再确定音高。</small>
          <output id="recognitionResultMode" aria-live="polite">当前结果：尚未解析</output>
          <span data-audio-control="recognitionReanalyze" style={{display:"contents"}} />
          <span data-audio-control="recognitionUndo" style={{display:"contents"}} />
        </section>
        <div className="source-player" id="sourcePlayer">
          <div className="source-player-head">
            <span className="source-file-icon">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6 2.5h5l3 3v12H6v-15Zm5 0v3h3M8.5 9v4.2a1.7 1.7 0 1 0 1 .9V8l3-.8v3.9a1.7 1.7 0 1 0 1 .9V5.5" />
              </svg>
            </span>
            <span className="source-file-copy">
              <strong id="sourceFileName">我的哼唱</strong>
              <small id="sourceFileMeta">已准备好</small>
            </span>
            <span data-audio-control="sourceDeleteBtn" style={{display:"contents"}} />
          </div>
          <audio id="sourceAudio" preload="metadata"></audio>
          <span data-audio-control="sourcePlayBtn" style={{display:"contents"}} />
        </div>

        <section className="studio-material-save" aria-label="保存录音与旋律">
          <output id="studioMaterialStatus" aria-live="polite">录音后可保存原声</output>
          <label className="sr-only" htmlFor="materialNameInput">录音或旋律名称</label>
          <span data-audio-control="materialNameInput" style={{display:"contents"}} />
          <span data-audio-control="saveMaterialBtn" style={{display:"contents"}} />
          <span data-audio-control="downloadStudioAudio" style={{display:"contents"}} />
          <span data-audio-control="studioOpenLibraryBtn" style={{display:"contents"}} />
        </section>
        <span data-audio-control="studioSongTranscription" style={{display:"contents"}} />

        <ol className="processing-steps" id="processingSteps">
          <li className="active"><i></i><span>收集声音</span><b>01</b></li>
          <li><i></i><span>追踪音高</span><b>02</b></li>
          <li><i></i><span>识别调性</span><b>03</b></li>
        </ol>
      </aside>
      </section>

      <section className="lower-deck">
      <details className="instrument-shelf studio-instrument-drawer" id="studioInstrumentDrawer">
        <summary><strong>音色库</strong><small id="studioCurrentInstrument">当前音色</small></summary>
        <label className="sr-only" htmlFor="studioInstrumentSearch">搜索音色</label>
        <span data-audio-control="studioInstrumentSearch" style={{display:"contents"}} />
        <div className="instrument-cards" id="instrumentCards"></div>
        <p id="studioInstrumentEmpty" hidden>没有匹配的音色</p>
      </details>

      <aside className="analysis-panel" id="analysisPanel">
        <div className="analysis-topline">
          <span>MELODY ANALYSIS</span>
          <span className="analysis-status" id="analysisStatus">等待分析</span>
        </div>
        <div className="key-display">
          <span id="keyName" aria-live="polite">—</span>
          <div>
            <strong id="scaleName">调性与音阶将在这里出现</strong>
            <small id="keyFriendly">唱得越稳定，识别越准确</small>
          </div>
        </div>
        <div className="scale-notes" id="scaleNotes" role="group" aria-label="试听音阶单音">
          <span>—</span><span>—</span><span>—</span><span>—</span><span>—</span><span>—</span><span>—</span>
        </div>
        <div className="analysis-stats">
          <div><strong id="noteCount">0</strong><span>音符</span></div>
          <div><strong id="rangeStat">—</strong><span>音域</span></div>
          <div><strong id="confidenceStat">—</strong><span id="keyConfidenceLabel">可信度</span></div>
        </div>
        <div className="analysis-footer">
          <span>相近调性</span>
          <strong id="relatedKey">等待旋律</strong>
        </div>
      </aside>
      </section>
    </section>
  );
}
