export function ArrangementPage() {
  return (
            <section className="view-panel arrangement-view" id="arrangementView" aria-labelledby="arrangementTitle" hidden>
              <header className="arrangement-heading">
                <div>
                  <h1 id="arrangementTitle">编曲台</h1>
                </div>
                <div className="arrangement-actions">
                  <button className="outline-action" id="arrangeBrowseDemo" type="button">示范曲</button>
                  <button className="outline-action" id="arrangeOpenAssistant" type="button" aria-controls="assistantSidebar" aria-expanded="false">AI 助手</button>
                  <button className="outline-action" id="arrangeAutoFillBtn" type="button">智能配器</button>
                  <button className="solid-action" id="addTrackBtn" type="button">＋ 添加音轨</button>
                </div>
              </header>


              <details className="arrangement-template-drawer" id="arrangementDemoDrawer">
                <summary>示范乐曲与编曲模板 <span>Night Pocket · Afterglow Drive · Hong Kong</span></summary>
                <section className="night-pocket-demo" aria-labelledby="nightPocketTitle">
                  <div className="night-pocket-info">
                    <p className="night-pocket-meta">放克流行 · 113 BPM · 35 秒</p>
                    <h2 id="nightPocketTitle">Night Pocket</h2>
                    <p>试听成品，或载入 7 条可编辑音符轨。钢琴和贝斯按乐句衔接，鼓和吉他保留切分。</p>
                    <a href="examples/night-pocket/credits.txt" target="_blank" rel="noopener">采样与许可</a>
                  </div>
                  <div className="night-pocket-controls">
                    <audio id="nightPocketMix" controls preload="none" src="examples/night-pocket/mix.mp3" aria-label="试听 Night Pocket 成品"></audio>
                    <div className="night-pocket-actions">
                      <button className="solid-action" id="editNightPocketBtn" type="button">载入可编辑音符</button>
                      <button className="outline-action" id="loadNightPocketBtn" type="button">载入成品分轨</button>
                      <button className="outline-action" id="restoreNightPocketBtn" type="button" disabled>恢复载入前编曲</button>
                      <button className="outline-action" id="undoNightPocketPhrase" type="button" hidden>撤销连贯调整</button>
                    </div>
                    <p id="nightPocketStatus" role="status"></p>
                  </div>
                </section>
                <section className="night-pocket-demo" aria-labelledby="afterglowDriveTitle">
                  <div className="night-pocket-info">
                    <p className="night-pocket-meta">Synthwave · 108 BPM · A 小调 · 49 秒</p>
                    <h2 id="afterglowDriveTitle">Afterglow Drive</h2>
                    <p>试听成品，或载入 8 条可编辑音符轨。约 0:18 进入 DX7 Flute 1 主旋律。</p>
                  </div>
                  <div className="night-pocket-controls">
                    <audio id="afterglowDriveMix" controls preload="metadata" src="examples/afterglow-drive/mix-v2.mp3" aria-label="试听 Afterglow Drive"></audio>
                    <div className="night-pocket-actions">
                      <button className="solid-action" id="loadAfterglowDriveBtn" type="button">载入可编辑音符</button>
                      <button className="outline-action" id="restoreAfterglowDriveBtn" type="button" disabled>恢复载入前编曲</button>
                    </div>
                    <p className="afterglow-status" id="afterglowDriveStatus" role="status"></p>
                  </div>
                </section>
                <div id="hongKongSessionHost"></div>
              </details>

              <div className="arrangement-transport-deck">
                <header className="arrangement-toolbar">
                  <div className="arrangement-transport">
                    <button className="transport-home" id="arrangeReturnStart" type="button" aria-label="回到开头" title="回到开头">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 6l-9 6 9 6z" /></svg>
                    </button>
                    <button className="play-button" id="arrangePlayBtn" type="button" aria-label="播放编曲">
                      <svg className="play-icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M8.5 5.3 19 12 8.5 18.7V5.3Z" />
                      </svg>
                      <svg className="pause-icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M8 5h3v14H8zm5 0h3v14h-3z" />
                      </svg>
                    </button>
                    <div className="arrangement-time-readout">
                      <strong id="arrangeTime">00:00.0</strong>
                      <span id="arrangeStatus">等待播放</span>
                    </div>
                  </div>
                  <div className="arrangement-toolbar-center">
                    <label className="tempo-control arrangement-tempo">
                      <span>速度</span>
                      <input id="arrangementTempoInput" type="number" defaultValue="84" min="50" max="160" step="1" aria-label="编曲速度 BPM" />
                      <small>BPM</small>
                    </label>
                    <button className="ghost-button" id="arrangeMetronomeBtn" type="button" aria-pressed="false">
                      <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M7 3h6l3 14H4L7 3Zm0 8h6M10 3l-2 8" />
                      </svg>
                      节拍器
                    </button>
                    <button className="outline-action" id="arrangeSaveBtn" type="button">保存编曲</button>
                    <button className="arrangement-export-shortcut" id="arrangementExportTopBtn" type="button" disabled>导出多轨 MIDI</button>
                  </div>
                  <div className="arrangement-summary">
                    <span><b id="arrangementTrackCount">0</b> 音轨</span>
                    <span><b id="arrangementNoteCount">0</b> 音符</span><span id="arrangementAudioSummary" hidden><b id="arrangementAudioCount">0</b> 原声</span>
                    <span><b id="arrangementLength">00:12</b> 长度</span>
                  </div>
                </header>

              <div id="arrangementSectionControls">
                <div className="arrangement-loop-row">
                  <button className="outline-action" id="arrangementLoopBtn" type="button" aria-describedby="arrangementLoopRange" aria-pressed="false" disabled>段落循环</button>
                  <output id="arrangementLoopRange" aria-live="polite">当前编曲没有段落，可载入示范曲</output>
                  <span id="templateNowPlaying"></span>
                </div>
                <div className="arrangement-section-chips" id="arrangementSections" aria-label="选择编曲段落"></div>
                <form className="arrangement-bar-loop" id="arrangementBarLoopForm">
                  <label>起始小节 <input id="arrangementBarLoopStart" type="number" min="1" step="1" defaultValue="1" required /></label>
                  <label>结束小节 <input id="arrangementBarLoopEnd" type="number" min="1" step="1" defaultValue="4" required /></label>
                  <button className="outline-action" type="submit" id="arrangementBarLoopBtn" aria-pressed="false">循环选中轨道</button>
                  <output id="arrangementBarLoopStatus" aria-live="polite"></output>
                </form>
              </div>

              </div>

              <div className="arrangement-workbench" id="arrangementWorkbench">
              <section className="arrangement-console" aria-label="编曲编辑区">
                <header className="timeline-topline">
                  <div className="timeline-title">
                    <h2>多轨时间线</h2>
                    <button className="play-button" id="timelinePlayBtn" type="button" aria-label="播放编曲" title="播放编曲">
                      <svg className="play-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.3 19 12 8.5 18.7V5.3Z" /></svg>
                      <svg className="pause-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zm5 0h3v14h-3z" /></svg>
                    </button>
                  </div>
                  <div className="track-layout-tools"><button id="aiTrackSelectTool" type="button" aria-pressed="false" title="点击或拖框选轨，Ctrl / Command 多选；点击时间线外取消选轨">选择</button><button id="timelineScissors" type="button" aria-pressed="false">✂ 剪刀</button><button id="timelineDeleteRegion" type="button" disabled>删除片段</button><button id="clearAllArrangementTracks" type="button">清空音轨</button><output id="aiTrackScope" aria-live="polite">未选择轨道</output><label><input id="arrangementMoveSnap" type="checkbox" defaultChecked /> 移动吸附 1/16 音符</label><button id="trackLayoutUndo" type="button" disabled>↶ 撤销音轨操作</button><button id="trackLayoutRedo" type="button" disabled>↷ 重做</button><output id="trackLayoutStatus" aria-live="polite">左侧 ⇅ 排序，轨内 ↔ 左右移动</output></div>
                  <div className="timeline-utility-shortcuts" role="group" aria-label="音频与素材工具">
                    <button type="button" data-timeline-panel="transcriptionPanel" aria-controls="transcriptionPanel" aria-expanded="false">音频转 MIDI</button>
                    <button type="button" data-timeline-panel="stemPanel" aria-controls="stemPanel" aria-expanded="false">原声分离</button>
                    <button type="button" data-timeline-panel="materialLibraryDetails" aria-controls="materialLibraryDetails" aria-expanded="false">素材库房</button>
                  </div>
                </header>
                <div className="timeline-utility-panels">
              <section className="arrangement-audio-tools" aria-label="音频工具">
              <details className="transcription-panel" id="transcriptionPanel" name="arrangement-audio">
                <summary><span>音频转 MIDI</span><small>可编辑音符</small></summary>
                <div className="transcription-body">
                  <p className="transcription-description" id="transcriptionServiceStatus" role="status">适合哼唱、独奏和简单录音。在设备上识别，无需加载分离模型。</p>

                  <form className="transcription-form" id="transcriptionForm">
                    <label className="transcription-mode">识别方式
                      <select id="transcriptionMode">
                        <option value="quick">快速识别 · 单旋律</option>
                        <option value="poly">快速识别 · 和弦与复音</option>
                        <option value="stems">分轨识别 · 人声、贝斯、伴奏</option>
                      </select>
                    </label>
                    <button id="transcriptionChoose" type="button" className="transcription-picker">
                      <span className="transcription-file-copy">
                        <strong id="transcriptionFileName">选择音频</strong>
                        <small id="transcriptionFormatHint">音频、MP4 或 MOV · 前 45 秒</small>
                      </span>
                      <span className="transcription-picker-action" aria-hidden="true">浏览</span>
                    </button>
                    <input id="transcriptionFile" type="file" accept="audio/*,video/mp4,video/quicktime,.wav,.mp3,.flac,.ogg,.m4a,.mp4,.mov" hidden />
                    <div className="transcription-actions">
                      <button id="transcriptionStart" className="transcription-primary" type="submit" disabled>识别音符</button>
                      <button id="transcriptionCancel" type="button" hidden>取消</button>
                      <button id="transcriptionImport" type="button">导入 MIDI</button>
                      <input id="transcriptionMidiFile" type="file" accept=".mid,.midi,audio/midi,audio/x-midi" hidden />
                    </div>
                  </form>

                  <output className="transcription-feedback" id="transcriptionStatus" role="status" hidden></output>
                  <section className="transcription-results" id="transcriptionResults" aria-label="转写结果" hidden>
                    <canvas id="transcriptionRoll" width="900" height="150" role="img" aria-label="待加入编曲的 MIDI 音符预览"></canvas>
                    <ul id="transcriptionSummary"></ul>
                    <div className="transcription-actions">
                      <button id="transcriptionPreview" type="button">试听 MIDI</button>
                      <button id="transcriptionApply" className="transcription-primary" type="button" disabled>加入编曲</button>
                      <button id="transcriptionDownload" type="button" hidden>下载 MIDI</button>
                    </div>
                  </section>
                  <button className="transcription-undo" id="transcriptionUndo" type="button" hidden>撤销本次导入</button>

                </div>
              </details>
              <details className="transcription-panel" id="stemPanel" name="arrangement-audio">
                <summary><span>原声分离</span><small>4 条音轨</small></summary>
                <div className="transcription-body">
                  <p className="transcription-description">在设备上提取人声、鼓、贝斯和伴奏。首次使用需要下载模型。</p>
                  <button id="stemChoose" type="button" className="transcription-picker">
                    <span className="transcription-file-copy">
                      <strong id="stemFileName">选择歌曲</strong>
                      <small>音频、MP4 或 MOV · 最长 45 秒</small>
                    </span>
                    <span className="transcription-picker-action" aria-hidden="true">浏览</span>
                  </button>
                  <input id="stemFile" type="file" accept="audio/*,video/mp4,video/quicktime,.m4a,.mp3,.wav,.mp4,.mov" hidden />
                  <output className="transcription-feedback" id="stemStatus" role="status" hidden></output>
                  <div className="transcription-actions">
                    <button id="stemFromStudio" type="button" hidden>使用创作台原声</button>
                    <button className="transcription-primary" id="stemStart" type="button" disabled>开始分离</button>
                    <button id="stemCancel" type="button" hidden>取消</button>
                    <button className="transcription-primary" id="stemApply" type="button" hidden>追加 4 条原声音轨</button>
                  </div>
                </div>
              </details>
              </section>
                <section className="material-library" id="arrangementLibrary" aria-label="编曲素材库">
                  <details id="materialLibraryDetails">
                    <summary><span><b>素材库房</b><small>从创作台带来的声音，随时再用</small></span><span className="material-count"><b id="materialLibraryCount">0</b> 段素材 ▾</span></summary>
                    <div className="material-library-body">
                      <div className="material-library-tools"><label className="sr-only" htmlFor="materialSearch">搜索素材</label><input id="materialSearch" type="search" placeholder="搜索你的灵感片段…" /><button id="materialImportBtn" type="button">导入素材备份</button><input id="materialImportInput" type="file" accept=".meldclip,.json" hidden /><button id="materialTrashToggle" type="button" aria-pressed="false">回收站</button></div>
                      <div id="materialList" className="material-list"></div><p id="materialEmpty" className="material-empty">正在打开本机素材库…</p>
                      <div className="material-selection"><output id="materialSelected">先选择一段素材</output><div><button id="materialPreviewOriginal" type="button" disabled>▶ 试听原声</button><button id="materialToMidi" type="button" hidden>转为 MIDI</button><button id="materialPreviewMelody" type="button" disabled>♫ 试听旋律</button><button id="materialExportBtn" type="button" disabled>导出素材备份</button><button id="materialRemoveBtn" type="button" disabled>移入回收站</button></div><audio id="materialOriginalAudio" controls hidden></audio></div>
                      <div className="material-insert-controls">
                        <label>放入内容<select id="materialInsertMode"><option value="melody">旋律音符 · 可换音色</option><option value="audio">原声录音 · 保留原速与原音高</option></select></label>
                        <label>目标音轨<select id="materialInsertTarget"><option value="new">新建一条音轨</option><option value="current">当前音轨</option></select></label>
                        <label>放入位置<select id="materialInsertAt"><option value="cursor">播放线所在位置</option><option value="bar">指定小节</option></select></label>
                        <label>第几小节<input id="materialInsertBar" type="number" min="1" max="999" step="1" defaultValue="1" disabled /></label>
                        <label className="inline-check"><input id="materialUseTimbre" type="checkbox" defaultChecked /> 使用素材音色</label>
                        <button id="materialInsertBtn" className="material-primary" type="button" disabled>＋ 放入音轨</button><button id="materialUndoInsert" type="button" disabled>↶ 撤销素材操作</button>
                      </div>
                      <div id="placedAudioClips" className="placed-audio-clips" aria-label="当前音轨的原声片段"></div>
                      <p className="material-footnote" id="materialStorageNote">素材独立保存在此浏览器。原声保持自然速度；旋律随工程速度播放。换设备或清理浏览器前，请导出素材备份。</p>
                    </div>
                  </details>
                </section>
                </div>
                <div className="arrangement-editor">
                  <aside className="arrangement-track-side">
                    <div className="arrangement-ruler-head">
                      <span>音轨</span>
                      <small>拖动排序 · FX 调音</small>
                    </div>
                    <div className="arrangement-track-headers" id="arrangementTrackHeaders"></div>
                  </aside>
                  <div className="arrangement-timeline">
                    <div className="arrangement-ruler" id="arrangementRuler" title="点击或拖动时间尺定位"></div>
                    <div className="arrangement-lanes" id="arrangementLanes"></div>
                    <div className="arrangement-playhead" id="arrangementPlayhead"><button type="button" id="arrangementSeekHandle" role="slider" aria-label="播放位置，左右拖动定位；方向键微调" aria-valuemin={0} aria-valuemax={12} aria-valuenow={0}><span aria-hidden="true">▼</span><output id="arrangementSeekTime" aria-hidden="true">00:00.0</output></button></div>
                    <div className="arrangement-empty" id="arrangementEmpty">
                      <strong>还没有音轨</strong>
                      <p>添加空白音轨，用下方键盘逐轨录制，也可填入创作台旋律。</p>
                      <button className="solid-action" id="arrangementEmptyAddBtn" type="button">添加第一条音轨</button>
                    </div>
                  </div>
                </div>

                <div id="trackRegionMenu" popover="auto">
                  <form id="trackRegionRepeatForm">
                    <label>重复次数 <input id="trackRegionRepeatCount" type="number" min="1" max="32" step="1" defaultValue="1" required /></label>
                    <button className="outline-action" type="submit">向后重复片段</button>
                  </form>
                </div>
                <div className="track-list-actions">
                  <button type="button" id="addEmptyTrack">＋ 空音轨</button>
                  <button type="button" id="removeTracks">− 删除音轨</button>
                </div>
                <section className="inline-roll-panel" aria-labelledby="inlineRollTitle">
                  <header className="inline-roll-header">
                    <h2 id="inlineRollTitle">钢琴卷帘</h2>
                    <label>音轨 <select id="inlineRollTrack" aria-label="钢琴卷帘音轨" disabled></select></label>
                    <button className="outline-action" type="button" data-midi-connect="">连接 MIDI 键盘</button>
                    <button className="outline-action" id="inlineRollExpand" type="button" disabled>全屏编辑</button>
                  </header>
                  <div id="inlineRollHost"></div>
                  <p id="inlineRollEmpty">添加音轨后即可在此编辑音符。</p>
                </section>
              </section>
              <section className="arrangement-utility" aria-label="录制与素材工具">
                <section className="performance-panel" aria-label="分轨键盘录制">
                  <div className="performance-heading"><div><h2>分轨录制</h2></div><output id="performanceStatus" aria-live="polite">选择待录音轨，开始演奏</output></div>
                  <div className="performance-controls">
                    <button className="outline-action" type="button" data-midi-connect="">连接 MIDI 键盘</button>
                    <label>待录音轨<select id="arrangeInputTrack" aria-label="待录音轨"></select></label>
                    <label>音色<select id="arrangeInputInstrument" aria-label="待录音轨音色"></select></label>
                    <label>开始拍（1=开头）<input id="arrangeRecordBeat" type="number" min="1" max="999" defaultValue="1" step="1" aria-label="录制开始拍（1=开头）" /></label>
                    <label>录制方式<select id="arrangeRecordMode" aria-label="录制方式"><option value="overdub">叠录 · 保留原音符</option><option value="replace">重录 · 替换选中轨</option></select></label>
                    <label className="inline-check"><input id="arrangeRecordQuantize" type="checkbox" defaultChecked /> 1/16 量化</label>
                    <label className="inline-check"><input id="arrangeRecordBacking" type="checkbox" defaultChecked /> 播放已有声部</label>
                  </div>
                  <div className="performance-actions">
                    <button className="record-take-button" id="arrangeRecordBtn" type="button">● 开始录制</button>
                    <button id="arrangeCancelTakeBtn" type="button" disabled>取消本次</button>
                    <button id="arrangeUndoTakeBtn" type="button" disabled>↶ 撤销写入</button>
                    <button id="arrangeOpenLibraryBtn" type="button">素材库房 ↑</button>
                    <button id="arrangeExportBtn" type="button">导出多轨 MIDI</button>
                    <div className="performance-octave" id="arrangeOctaveControls"><button id="arrangeOctaveDown" type="button" aria-label="键盘降低八度">−</button><span id="arrangeKeyboardRange">C3 — C5</span><button id="arrangeOctaveUp" type="button" aria-label="键盘升高八度">＋</button></div>
                  </div>
                  <div id="performancePlayArea" tabIndex={0} aria-label="编曲键盘与打击垫">
                    <div className="performance-keyboard-scroll" id="arrangeKeyboardScroll"><div className="performance-keyboard" id="arrangeKeyboard" tabIndex={0} role="group" aria-label="编曲演奏键盘"></div></div>
                    <div className="drum-pad-grid" id="arrangeDrumPads" role="group" aria-label="鼓组打击垫" hidden></div>
                  </div>
                  <section className="drum-step-panel" id="drumStepPanel" aria-label="16 步鼓机" hidden>
                    <div className="drum-step-heading"><div><strong>16 步鼓机</strong><p>当前待录轨 · 从所选开始拍写入一小节 · 每步为十六分音符</p></div><div className="drum-pattern-actions"><button type="button" data-drum-pattern="funk">Funk 切分</button><button type="button" data-drum-pattern="pop80">80s 流行</button><button type="button" data-drum-pattern="dance">四拍舞曲</button><button type="button" data-drum-pattern="clear">清空本小节</button><button type="button" id="previewDrumBar">▶ 试听本小节</button></div></div>
                    <div className="drum-step-scroll"><div id="drumStepLanes"></div></div>
                  </section>
                  <p className="performance-hint">A W S E D F T G Y H U J K 弹奏 · Z / X 切换八度 · R 开始 / 停止录制 · 按住延音，松开结束音符 · 支持和弦。录好后换一条轨，继续叠加。</p>
                </section>

                <footer className="arrangement-footer">
                  <p><i></i> <span id="arrangementFooterStorage">编曲草稿保存在本机；保存作品可同步到已登录账户</span></p>
                  <button className="text-button" id="arrangeBackStudioBtn" type="button">返回创作台</button>
                </footer>
              </section>
                <div className="arrangement-inspector">
                <div id="arrangementAssistantDock">
                <aside className="assistant-sidebar assistant-floating collapsed" id="assistantSidebar" aria-label="AI 编曲助手">
                  <header className="assistant-sidebar-header"><button className="assistant-launcher" type="button" id="assistantSidebarToggle" aria-expanded="false" aria-controls="arrangementAIPanel" aria-label="打开 AI 编曲助手" title="AI 编曲助手"><img src="brand/melohum-mark.svg" alt="" /><span className="assistant-launcher-label">AI 编曲助手</span><small id="assistantCurrentPage" hidden></small></button><span id="assistantQuestionBadge" hidden>通用问答</span><button className="assistant-close" type="button" id="assistantSidebarClose" aria-label="收起 AI 编曲助手" title="收起">×</button></header>
    <section className="arrangement-ai-panel" id="arrangementAIPanel" aria-label="AI 编曲实验助手">
                <div className="assistant-intro">
                  <h2>AI 编曲助手</h2>
                  <div className="assistant-task-tabs" role="group" aria-label="助手用途" data-assistant-compose-only="">
                    <button type="button" data-assistant-task="chat" aria-pressed="true">通用问答</button>
                    <button type="button" data-assistant-task="compose" aria-pressed="false">AI 成曲</button>
                  </div>
                  <div className="assistant-task-tabs assistant-compose-options" id="assistantComposeScope" role="group" aria-label="AI 成曲选项" hidden>
                    <button type="button" data-compose-scope="track" aria-pressed="false">局部调整</button>
                    <button type="button" data-compose-scope="song" aria-pressed="true">重新生成全曲</button>
                  </div>
                  <output className="assistant-status" id="assistantStatus" aria-live="polite">本地示例模式 · 尚未接入模型</output>
                  <select id="assistantMode" hidden aria-label="助手服务状态"><option value="demo">本机示例</option><option value="online" disabled>在线服务</option></select>
                  <details className="assistant-options" data-assistant-compose-only=""><summary>助手设置与快捷示例</summary>
                  <label className="inline-check"><input type="checkbox" id="assistantPreferRecorded" defaultChecked /> 优先使用真实采样</label>
                  <p className="assistant-mode-note">AI 成曲会生成主旋律、和声、贝斯与鼓组音符，并分配段落。需登录且模型服务可用；示例模式仅演示预设操作。应用完整分轨将替换当前编曲，可撤销恢复。</p>
                  <button className="assistant-link" id="assistantReconnect" type="button">检测模型服务 ↗</button>
                  <div id="assistantExamples" className="assistant-examples" aria-label="示例想法">
                    <button type="button" data-assistant-example="我要动次打次，军鼓混响强一点">动次打次 + 强混响军鼓 ↗</button>
                    <button type="button" data-assistant-example="让当前音轨更明亮，音量小一点">当前音色更亮、音量更小 ↗</button>
                    <button type="button" data-assistant-example="新增一条切分 Funk 吉他实验轨">新增切分 Funk 吉他 ↗</button>
                  </div>
                  <div className="assistant-range-controls">
                    <label>实验目标<select id="assistantScope" aria-label="实验目标"><option value="new">优先新建实验轨</option><option value="selected">优先调整当前轨</option></select></label>
                    <label>从第几小节<input id="assistantStartBar" type="number" defaultValue="1" min="1" max="256" step="1" aria-label="实验开始小节" /></label>
                    <label>实验小节数<input id="assistantBars" type="number" defaultValue="4" min="1" max="16" step="1" aria-label="实验小节数" /></label>
                  </div>
                  </details>
                  <output className="assistant-selected-track" id="assistantSelectedTrack">当前轨：—</output>
                </div>
                <div id="assistantPageQuestions" className="assistant-examples" aria-label="当前页面的建议问题" hidden></div><div className="assistant-conversation">
                  <div className="assistant-messages" id="assistantMessages" role="log" aria-label="编曲对话" aria-live="polite"></div>
                  <div className="assistant-reading-tools">
                    <button id="assistantExpandReading" type="button" aria-haspopup="dialog" aria-controls="assistantReadingDialog">展开阅读</button>
                  </div>
                  <section className="assistant-plan" id="assistantPlan" aria-label="待试听方案" hidden><strong id="assistantPlanLabel">示例实验方案</strong><ul id="assistantChanges"></ul></section>
                  <section id="assistantSingleTrack" className="assistant-plan" aria-label="单轨草稿" hidden>
                    <label id="assistantTrackInstrumentLabel" hidden>选择单轨乐器<select id="assistantTrackInstrument"></select></label>
                    <output id="assistantTrackStatus" role="status"></output>
                    <div id="assistantTrackChoices" hidden>
                      <button type="button" data-single-track="save">保存到素材库</button>
                      <button type="button" data-single-track="append">追加为新轨</button>
                      <button type="button" data-single-track="replace">替换全部音轨</button>
                    </div>
                  </section>
                  <form id="assistantForm" className="assistant-form"><label htmlFor="assistantPrompt">你的音乐想法</label><div className="assistant-image-tools"><button type="button" id="assistantImagePick">＋ 添加参考图</button><input id="assistantImageInput" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden /><span>也可直接粘贴图片</span></div><div className="assistant-image-preview" id="assistantImagePreview" hidden></div><textarea id="assistantPrompt" maxLength={4000} rows={3} placeholder="例如：生成 32 小节 Dubstep，140 BPM；前奏、主题、Drop、结尾，鼓、低音、和声与主旋律分工明确。可粘贴曲谱、参考图或编曲截图。"></textarea><div><small>Enter 提交 · Shift + Enter 换行</small><button type="submit" id="assistantSend">提交</button></div><button type="button" className="solid-action" id="assistantApply" hidden>应用到编曲</button></form>
                  <div className="assistant-experiment-actions" data-assistant-compose-only=""><button id="assistantPreview" type="button" disabled>▶ 单独试听本次实验</button><button id="assistantUndo" type="button" disabled>↶ 撤销本次实验</button></div>
                  <output className="assistant-effect-readout" id="assistantEffectReadout" data-assistant-compose-only="">可单独调整军鼓混响</output>
                </div>
              </section>
                </aside>
                </div>
                <section className="track-channel-panel" id="trackChannelPanel" aria-label="音轨通道处理">
                  <details id="trackChannelDetails"><summary><span><b>音轨通道</b><small id="trackChannelName">选择一条音轨</small></span><output id="trackChannelReduction">压缩衰减 0.0 dB</output></summary>
                    <div className="track-channel-body" data-channel-section="basic">
                      <div className="track-channel-pages" role="group" aria-label="通道参数分类">
                        <button type="button" data-channel-page="basic" aria-pressed="true">基础</button>
                        <button type="button" data-channel-page="eq" aria-pressed="false">EQ</button>
                        <button type="button" data-channel-page="compressor" aria-pressed="false">压缩</button>
                      </div>
                      <div className="track-channel-toolbar"><label>当前音轨<select id="trackChannelSelect" aria-label="当前调音音轨"></select></label><label data-channel-category="basic">素材起点（拍）<input id="trackChannelPosition" type="number" min="1" step="0.25" defaultValue="1" /></label><label data-channel-category="basic"><input id="channel-bypass" type="checkbox" /> 旁路通道处理</label><button id="trackChannelReset" data-channel-category="basic" type="button">重置通道</button></div>
                    <div className="channel-visuals" data-channel-category="eq">
                      <figure><figcaption>EQ 频率响应</figcaption><canvas id="channelEqResponse" width="480" height="130" role="img" aria-label="所选音轨的 EQ 频率响应"></canvas></figure>
                      <figure><figcaption>输出波形</figcaption><canvas id="channelWaveform" width="480" height="110" role="img" aria-label="所选音轨的实时输出波形"></canvas></figure>
                    </div><div className="track-channel-switches"><label data-channel-category="eq">滤波类型<select id="channel-filterType"><option value="off">关闭</option><option value="lowpass">低通 LPF</option><option value="highpass">高通 HPF</option><option value="bandpass">带通 BPF</option><option value="notch">陷波 NOTCH</option></select></label><label data-channel-category="compressor"><input id="channel-compressor" type="checkbox" /> 启用压缩器</label><small>滤波、EQ、压缩和声像可边播放边调整；MIDI、采样乐器和原声录音均经过通道处理。</small></div><div id="trackChannelGroups" className="track-channel-groups"></div></div>
                  </details>
                </section>
                </div>
              </div>
            </section>
  );
}
