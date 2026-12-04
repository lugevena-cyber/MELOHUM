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
          <button className="solid-action" id="studioOpenAssistant" type="button">AI 成曲</button>
        <button className="key-summary" id="keySummary" type="button" aria-label="查看调性分析">
          <span className="key-summary-label">当前调性</span>
          <span className="key-summary-main">
            <strong id="headerKey">等待哼唱</strong>
            <i id="keyConfidenceDial" aria-hidden="true"></i>
          </span>
          <span className="key-summary-note" id="headerKeyNote">音高识别后自动填入</span>
        </button>
        </div>
      </section>

      <section className="studio-deck" aria-label="哼唱编曲工作台">
      <aside className="track-rail">
        <div className="rail-heading">
          <span>主奏音色</span>
        </div>
        <button type="button" className="rail-instrument studio-open-instruments" id="studioOpenInstruments" aria-controls="studioInstrumentDrawer">打开音色库</button>
      </aside>

      <section className="main-stage">
        <header className="stage-header">
          <div className="take-info">
            <span className="live-status"><i></i><span id="stageStateText">准备录音</span></span>
            <span className="take-divider"></span>
            <span id="stageDetail">尚无旋律片段</span>
          </div>
          <div className="view-switch" aria-label="可视化视图">
            <button className="active" id="pitchViewBtn" type="button">音高</button>
            <button id="waveViewBtn" type="button">波形</button>
          </div>
          <button className="scale-snap-toggle" id="scaleSnapBtn" type="button" aria-pressed="false" title="可选：把识别结果修正为调内音；默认保留半音">
            <i></i>识别调内音
          </button>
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
            <button className="text-button" id="demoBtn" type="button">载入示例旋律 <span>↗</span></button>
            <button className="text-button" id="startBlankBtn" type="button">从空白手写旋律 ↗</button>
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
          <div className="pitch-editor-selection"><span className="pitch-editor-badge">↔ 音符编辑</span><output id="pitchSelection" aria-live="polite">拖动音符移动，可与其他音符重叠</output></div>
          <div className="pitch-editor-actions">
            <button id="pitchAddBtn" type="button">＋ 添加音符</button><button id="pitchDrawBtn" type="button" aria-pressed="false">画笔添加</button>
            <button id="pitchDeleteBtn" type="button" disabled>删除选中</button>
            <button id="pitchDownBtn" type="button" aria-label="降低音高" disabled>− 音高</button><button id="pitchUpBtn" type="button" aria-label="升高音高" disabled>＋ 音高</button>
            <button id="pitchUndoBtn" type="button" disabled>↶ 撤销</button><button id="pitchRedoBtn" type="button" disabled>↷ 重做</button>
          </div>
          <div className="note-inspector">
            <label>选择音符<select id="noteSelect" aria-label="选择要编辑的音符"></select></label>
            <label>音高<select id="notePitch" aria-label="音符音高"></select></label>
            <label>起点（秒）<input id="noteStart" type="number" min="0" max="600" step="0.001" aria-label="音符起点（秒）" /></label>
            <label>时长（秒）<input id="noteDuration" type="number" min="0.01" max="60" step="0.001" aria-label="音符时长（秒）" /></label>
            <label>当前调性 · 主音<select id="editorKeyTonic" aria-label="当前调性主音"></select></label><label>调式<select id="editorKeyMode" aria-label="编辑调式"><option value="major">自然大调</option><option value="minor">自然小调</option></select></label>
            <label className="inline-check"><input type="checkbox" id="editScaleSnap" defaultChecked /> 编辑吸附调内音</label>
            <label className="inline-check"><input type="checkbox" id="noteTimeSnap" /> 1/16 节拍吸附</label>
          </div>
          <small>切换主音或调式只更新音阶与吸附，已写音符不变。上下跟手拖动，松手落在当前调式内；↑ ↓ 按调内音移动。默认时间连续，勾选节拍吸附后才按网格调整。左右拖动移时间 · 右侧 ↔ 改时长 · 双击空白加音符 · Delete 删除 · Ctrl/⌘ Z 撤销。允许重叠与和弦。</small>
        </div>

        <section id="rhythmReview" className="rhythm-review" aria-label="未定音高的节奏起音" hidden>
          <strong id="rhythmReviewSummary"></strong>
          <p>“嚓、咔”等闷音先保留节奏，不猜音高。选择音高后，点击标记加入可编辑旋律。</p>
          <label>为标记指定音高<select id="rhythmPitch" aria-label="为节奏标记指定音高"></select></label>
          <div id="rhythmHitList" className="rhythm-hit-list"></div>
        </section>
        <section className="grand-piano-panel" id="grandPianoPanel" aria-label="真实乐器采样试听">
          <div><small>REAL INSTRUMENT / SAMPLES</small><strong id="sampleInstrumentTitle">Grand Piano · 三角钢琴</strong><output id="grandPianoStatus" aria-live="polite">正在准备钢琴采样…</output><span id="sampleInstrumentDetail">真实琴槌起音、琴弦共鸣与自然余韵</span><a id="sampleInstrumentCredit" href="samples/grand-piano/ATTRIBUTION.txt" target="_blank" rel="noopener">采样：Alexander Holm / Salamander · CC BY 3.0</a></div><button id="grandPianoAuditionBtn" type="button">▶ 试听 Grand Piano</button>
        </section>
        <div className="timeline-strip" aria-hidden="true">
          <span>00:00</span>
          <div className="timeline-ticks"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <span id="durationLabel">00:08</span>
        </div>

        <footer className="transport">
          <div className="transport-left">
            <button className="play-button" id="playBtn" type="button" aria-label="播放旋律" disabled>
              <svg className="play-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8.5 5.3 19 12 8.5 18.7V5.3Z" />
              </svg>
              <svg className="pause-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5h3v14H8zm5 0h3v14h-3z" />
              </svg>
            </button>
            <div className="play-copy">
              <span id="playLabel">试听旋律</span>
              <small id="playSubLabel">先录入一段哼唱</small>
            </div>
          </div>

          <label className="tempo-control">
            <span>速度</span>
            <input id="tempoInput" type="number" defaultValue="84" min="50" max="160" step="1" aria-label="速度 BPM" />
            <small>BPM</small>
          </label>

          <div className="transport-actions">
            <button className="ghost-button" id="loopBtn" type="button" aria-pressed="false">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4 6h9.5L11 3.5M16 14H6.5L9 16.5M14 6l2 2-2 2M6 14l-2-2 2-2" />
              </svg>
              循环
            </button>
            <button className="ghost-button" id="metronomeBtn" type="button" aria-pressed="false">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M7 3h6l3 14H4L7 3Zm0 8h6M10 3l-2 8" />
              </svg>
              节拍器
            </button>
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
          <button type="button" id="studioRefreshInputs">选择麦克风或音频接口</button>
          <label><input id="studioRawRecording" type="checkbox" /> 仅录原声</label>
          <label title="部分移动设备会自行处理降噪"><input id="studioNoiseSuppression" type="checkbox" /> 麦克风降噪</label>
          <label title="部分移动设备会自行处理回声"><input id="studioEchoCancellation" type="checkbox" /> 回声消除</label>
        </div>
        <div className="record-zone">
          <div className="record-rings" aria-hidden="true"></div>
          <button className="record-button" id="recordBtn" type="button" aria-label="开始录音">
            <span className="record-core">
              <svg className="mic-icon" viewBox="0 0 28 28" aria-hidden="true">
                <rect x="10" y="4" width="8" height="13" rx="4" />
                <path d="M7 13.5a7 7 0 0 0 14 0M14 20.5V24M10 24h8" />
              </svg>
              <svg className="stop-icon" viewBox="0 0 28 28" aria-hidden="true">
                <rect x="8" y="8" width="12" height="12" rx="2" />
              </svg>
            </span>
          </button>
          <strong id="recordLabel">点击开始哼唱</strong>
          <span className="record-time" id="recordTime">00:00.0</span>
        </div>

        <div className="level-meter" id="levelMeter" aria-hidden="true"></div>

        <div className="upload-separator"><span>或者</span></div>

        <button className="upload-button" id="uploadBtn" type="button">
          <svg viewBox="0 0 22 22" aria-hidden="true">
            <path d="M11 15V3m0 0L7 7m4-4 4 4M4 13v5h14v-5" />
          </svg>
          <span>
            <strong>上传音频 / 视频</strong>
            <small>MP3、WAV、M4A、MP4、MOV · 分析前 45 秒</small>
          </span>
          <b>＋</b>
        </button>
        <input id="audioInput" type="file" accept="audio/*,video/mp4,video/quicktime,.mp4,.mov,.m4a,.aac,.wav,.mp3,.flac,.ogg,.aiff,.aif" hidden />

        <section className="recognition-controls" aria-label="选择输入识别方式">
          <label>输入方式<select id="recognitionMode"><option value="vocal">人声哼唱</option><option value="instrument">模仿乐器</option></select></label>
          <label id="recognitionInstrumentField" hidden>模仿对象（识别方式）<select id="recognitionInstrument"></select></label>
          <label className="recognition-onset"><input id="recognitionOnsetFirst" type="checkbox" /> 按每次发声识别（如 Bang）</label>
          <small>以第一个稳定音高为准，延音不拆分；连奏旋律可关闭。</small>
          <p id="recognitionHint">以连贯音高为主，保留自然延音与颤音。</p>
          <small>识别方式不改变回放音色；拨弦音节先识别节奏，再确定音高。</small>
          <output id="recognitionResultMode" aria-live="polite">当前结果：尚未解析</output>
          <button id="recognitionReanalyze" type="button" disabled>按此模式重新解析原声</button>
          <button id="recognitionUndo" type="button" title="可退回最近 5 次解析，音符编辑仍用 Ctrl / ⌘ Z" hidden>撤销解析</button>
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
            <button className="source-delete" id="sourceDeleteBtn" type="button" aria-label="移除录音">×</button>
          </div>
          <audio id="sourceAudio" preload="metadata"></audio>
          <button className="source-play" id="sourcePlayBtn" type="button" aria-label="播放原始人声">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 3 8 5-8 5V3Z" /></svg>
          </button>
        </div>

        <section className="studio-material-save" aria-label="保存录音与旋律">
          <output id="studioMaterialStatus" aria-live="polite">录音后可保存原声</output>
          <label className="sr-only" htmlFor="materialNameInput">录音或旋律名称</label>
          <input id="materialNameInput" maxLength={60} placeholder="名称（选填）" />
          <button id="saveMaterialBtn" type="button" disabled>保存录音</button>
          <button id="downloadStudioAudio" type="button" hidden>下载原声</button>
          <button id="studioOpenLibraryBtn" type="button">已存素材</button>
        </section>
        <button className="upload-button" id="studioSongTranscription" type="button">转为 MIDI</button>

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
        <input type="search" id="studioInstrumentSearch" placeholder="搜索音色（如 DX7）…" />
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
