export function ArrangementPage() {
  return (
            <section className="view-panel arrangement-view" id="arrangementView" aria-labelledby="arrangementTitle" hidden>
              <header className="arrangement-heading">
                <div>
                  <h1 id="arrangementTitle">编曲台</h1>
                </div>
                <div className="arrangement-actions">
                  <span data-audio-control="arrangeBrowseDemo" style={{display:"contents"}} />
                  <span id="assistantOpenHost" style={{display:"contents"}} />
                  <span data-audio-control="arrangeAutoFillBtn" style={{display:"contents"}} />
                  <span data-audio-control="addTrackBtn" style={{display:"contents"}} />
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
                      <span data-audio-control="editNightPocketBtn" style={{display:"contents"}} />
                      <span data-audio-control="loadNightPocketBtn" style={{display:"contents"}} />
                      <span data-audio-control="restoreNightPocketBtn" style={{display:"contents"}} />
                      <span data-audio-control="undoNightPocketPhrase" style={{display:"contents"}} />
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
                      <span data-audio-control="loadAfterglowDriveBtn" style={{display:"contents"}} />
                      <span data-audio-control="restoreAfterglowDriveBtn" style={{display:"contents"}} />
                    </div>
                    <p className="afterglow-status" id="afterglowDriveStatus" role="status"></p>
                  </div>
                </section>
                <div id="hongKongSessionHost"></div>
              </details>

              <div className="arrangement-transport-deck">
                <header className="arrangement-toolbar">
                  <div className="arrangement-transport">
                    <span data-audio-control="arrangeReturnStart" style={{display:"contents"}} />
                    <span data-audio-control="arrangePlayBtn" style={{display:"contents"}} />
                    <div className="arrangement-time-readout">
                      <strong id="arrangeTime">00:00.0</strong>
                      <span id="arrangeStatus">等待播放</span>
                    </div>
                  </div>
                  <div className="arrangement-toolbar-center">
                    <label className="tempo-control arrangement-tempo">
                      <span>速度</span>
                      <span data-audio-control="arrangementTempo" style={{display:"contents"}} />
                      <small>BPM</small>
                    </label>
                    <span data-audio-control="arrangeMetronomeBtn" style={{display:"contents"}} />
                    <span data-audio-control="arrangeSaveBtn" style={{display:"contents"}} />
                    <span data-audio-control="arrangementExportTopBtn" style={{display:"contents"}} />
                  </div>
                  <div className="arrangement-summary">
                    <span><b id="arrangementTrackCount">0</b> 音轨</span>
                    <span><b id="arrangementNoteCount">0</b> 音符</span><span id="arrangementAudioSummary" hidden><b id="arrangementAudioCount">0</b> 原声</span>
                    <span><b id="arrangementLength">00:12</b> 长度</span>
                  </div>
                </header>

              <div id="arrangementSectionControls">
                <div className="arrangement-loop-row">
                  <span data-audio-control="arrangementLoopBtn" style={{display:"contents"}} />
                  <output id="arrangementLoopRange" aria-live="polite">当前编曲没有段落，可载入示范曲</output>
                  <span id="templateNowPlaying"></span>
                </div>
                <div className="arrangement-section-chips" id="arrangementSections" aria-label="选择编曲段落"></div>
                <span data-audio-control="arrangementBarLoopForm" style={{display:"contents"}} />
              </div>

              </div>

              <div className="arrangement-workbench" id="arrangementWorkbench">
              <section className="arrangement-console" aria-label="编曲编辑区">
                <header className="timeline-topline">
                  <div className="timeline-title">
                    <h2>多轨时间线</h2>
                    <span data-audio-control="timelinePlayBtn" style={{display:"contents"}} />
                  </div>
                  <div className="track-layout-tools"><span data-audio-control="aiTrackSelectTool" style={{display:"contents"}} /><span id="timelineEditActions" style={{display:"contents"}}></span><span data-audio-control="clearAllArrangementTracks" style={{display:"contents"}} /><output id="aiTrackScope" aria-live="polite">未选择轨道</output><label><input id="arrangementMoveSnap" type="checkbox" defaultChecked /> 移动吸附 1/16 音符</label><output id="trackLayoutStatus" aria-live="polite">左侧 ⇅ 排序，轨内 ↔ 左右移动</output></div>
                  <div className="timeline-utility-shortcuts" role="group" aria-label="音频与素材工具">
                    <span id="timelinePanelButtons" style={{display:"contents"}} />
                  </div>
                </header>
                <div className="timeline-utility-panels">
              <section className="arrangement-audio-tools" aria-label="音频工具">
              <details className="transcription-panel" id="transcriptionPanel" name="arrangement-audio"></details>
              <details className="transcription-panel" id="stemPanel" name="arrangement-audio"></details>
              </section>
                <section className="material-library" id="arrangementLibrary" aria-label="编曲素材库">
                  <details id="materialLibraryDetails">
                    <summary><span><b>素材库房</b><small>从创作台带来的声音，随时再用</small></span><span className="material-count"><b id="materialLibraryCount">0</b> 段素材 ▾</span></summary>
                    <div className="material-library-body">
                      <div className="material-library-tools"><label className="sr-only" htmlFor="materialSearch">搜索素材</label><span data-audio-control="materialSearch" style={{display:"contents"}} /><span data-audio-control="materialImportBtn" style={{display:"contents"}} /><span data-audio-control="materialImportInput" style={{display:"contents"}} /><span data-audio-control="materialTrashToggle" style={{display:"contents"}} /></div>
                      <div id="materialList" className="material-list"></div><p id="materialEmpty" className="material-empty">正在打开本机素材库…</p>
                      <div className="material-selection"><output id="materialSelected">先选择一段素材</output><div><span data-audio-control="materialPreviewOriginal" style={{display:"contents"}} /><span data-audio-control="materialToMidi" style={{display:"contents"}} /><span data-audio-control="materialPreviewMelody" style={{display:"contents"}} /><span data-audio-control="materialExportBtn" style={{display:"contents"}} /><span data-audio-control="materialRemoveBtn" style={{display:"contents"}} /></div><audio id="materialOriginalAudio" controls hidden></audio></div>
                      <div className="material-insert-controls">
                        <label>放入内容<span data-audio-control="materialInsertMode" style={{display:"contents"}} /></label>
                        <label>目标音轨<span data-audio-control="materialInsertTarget" style={{display:"contents"}} /></label>
                        <label>放入位置<span data-audio-control="materialInsertAt" style={{display:"contents"}} /></label>
                        <label>第几小节<input id="materialInsertBar" type="number" min="1" max="999" step="1" defaultValue="1" disabled /></label>
                        <label className="inline-check"><input id="materialUseTimbre" type="checkbox" defaultChecked /> 使用素材音色</label>
                        <span data-audio-control="materialInsertBtn" style={{display:"contents"}} /><span data-audio-control="materialUndoInsert" style={{display:"contents"}} />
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
                      <span data-audio-control="arrangementEmptyAddBtn" style={{display:"contents"}} />
                    </div>
                  </div>
                </div>

                <div id="trackRegionMenu" popover="auto">
                </div>
                <div className="track-list-actions">
                  <span data-audio-control="addEmptyTrack" style={{display:"contents"}} />
                  <span data-audio-control="removeTracks" style={{display:"contents"}} />
                </div>
                <section className="inline-roll-panel" aria-labelledby="inlineRollTitle">
                  <header className="inline-roll-header">
                    <h2 id="inlineRollTitle">钢琴卷帘</h2>
                    <span id="inlineRollTrackControls" style={{display:"contents"}} />
                    <span data-audio-control="midiConnect" style={{display:"contents"}} />
                  </header>
                  <div id="inlineRollHost"></div>
                  <p id="inlineRollEmpty">添加音轨后即可在此编辑音符。</p>
                </section>
              </section>
              <section className="arrangement-utility" aria-label="录制与素材工具">
                <section className="performance-panel" aria-label="分轨键盘录制">
                  <div className="performance-heading"><div><h2>分轨录制</h2></div><output id="performanceStatus" aria-live="polite">选择待录音轨，开始演奏</output></div>
                  <div className="performance-controls">
                    <span data-audio-control="midiConnect" style={{display:"contents"}} />
                    <label>待录音轨<span data-audio-control="arrangeInputTrack" style={{display:"contents"}} /></label>
                    <label>音色<span data-audio-control="arrangeInputInstrument" style={{display:"contents"}} /></label>
                    <label>开始拍（1=开头）<span data-audio-control="arrangeRecordBeat" style={{display:"contents"}} /></label>
                    <label>录制方式<select id="arrangeRecordMode" aria-label="录制方式"><option value="overdub">叠录 · 保留原音符</option><option value="replace">重录 · 替换选中轨</option></select></label>
                    <label className="inline-check"><input id="arrangeRecordQuantize" type="checkbox" defaultChecked /> 1/16 量化</label>
                    <label className="inline-check"><input id="arrangeRecordBacking" type="checkbox" defaultChecked /> 播放已有声部</label>
                  </div>
                  <div className="performance-actions">
                    <span data-audio-control="arrangeRecordBtn" style={{display:"contents"}} />
                    <span data-audio-control="arrangeCancelTakeBtn" style={{display:"contents"}} />
                    <span data-audio-control="arrangeUndoTakeBtn" style={{display:"contents"}} />
                    <span data-audio-control="arrangeOpenLibraryBtn" style={{display:"contents"}} />
                    <span data-audio-control="arrangeExportBtn" style={{display:"contents"}} />
                    <div className="performance-octave" id="arrangeOctaveControls"><span data-audio-control="arrangeOctaveDown" style={{display:"contents"}} /><span id="arrangeKeyboardRange">C3 — C5</span><span data-audio-control="arrangeOctaveUp" style={{display:"contents"}} /></div>
                  </div>
                  <div id="performancePlayArea" tabIndex={0} aria-label="编曲键盘与打击垫">
                    <div className="performance-keyboard-scroll" id="arrangeKeyboardScroll"><div className="performance-keyboard" id="arrangeKeyboard" tabIndex={0} role="group" aria-label="编曲演奏键盘"></div></div>
                    <div className="drum-pad-grid" id="arrangeDrumPads" role="group" aria-label="鼓组打击垫" hidden></div>
                  </div>
                  <section className="drum-step-panel" id="drumStepPanel" aria-label="16 步鼓机" hidden>
                    <div className="drum-step-heading"><div><strong>16 步鼓机</strong><p>当前待录轨 · 从所选开始拍写入一小节 · 每步为十六分音符</p></div><div className="drum-pattern-actions" id="drumPatternHost"></div></div>
                    <div className="drum-step-scroll"><div id="drumStepLanes"></div></div>
                  </section>
                  <p className="performance-hint">A W S E D F T G Y H U J K 弹奏 · Z / X 切换八度 · R 开始 / 停止录制 · 按住延音，松开结束音符 · 支持和弦。录好后换一条轨，继续叠加。</p>
                </section>

                <footer className="arrangement-footer">
                  <p><i></i> <span id="arrangementFooterStorage">编曲草稿保存在本机；保存作品可同步到已登录账户</span></p>
                  <span data-audio-control="arrangeBackStudioBtn" style={{display:"contents"}} />
                </footer>
              </section>
                <div className="arrangement-inspector">
                <div id="arrangementAssistantDock">
                <aside className="assistant-sidebar assistant-floating collapsed" id="assistantSidebar" aria-label="AI 编曲助手"></aside>
                </div>
                <section className="track-channel-panel" id="trackChannelPanel" aria-label="音轨通道处理">
                  <details id="trackChannelDetails"><summary><span><b>音轨通道</b><small id="trackChannelName">选择一条音轨</small></span><output id="trackChannelReduction">压缩衰减 0.0 dB</output></summary>
                    <div className="track-channel-body" data-channel-section="basic">
                      <div className="track-channel-pages" role="group" aria-label="通道参数分类">
                        <span data-audio-control="channelPages" style={{display:"contents"}} />
                      </div>
                      <div className="track-channel-toolbar"><label>当前音轨<span data-audio-control="trackChannelSelect" style={{display:"contents"}} /></label><label data-channel-category="basic">素材起点（拍）<span data-audio-control="trackChannelPosition" style={{display:"contents"}} /></label><label data-channel-category="basic"><span data-audio-control="channel-bypass" style={{display:"contents"}} /> 旁路通道处理</label><span data-audio-control="trackChannelReset" style={{display:"contents"}} /></div>
                    <div className="channel-visuals" data-channel-category="eq">
                      <figure><figcaption>EQ 频率响应</figcaption><canvas id="channelEqResponse" width="480" height="130" role="img" aria-label="所选音轨的 EQ 频率响应"></canvas></figure>
                      <figure><figcaption>输出波形</figcaption><canvas id="channelWaveform" width="480" height="110" role="img" aria-label="所选音轨的实时输出波形"></canvas></figure>
                    </div><div className="track-channel-switches"><label data-channel-category="eq">滤波类型<span data-audio-control="channel-filterType" style={{display:"contents"}} /></label><label data-channel-category="compressor"><span data-audio-control="channel-compressor" style={{display:"contents"}} /> 启用压缩器</label><small>滤波、EQ、压缩和声像可边播放边调整；MIDI、采样乐器和原声录音均经过通道处理。</small></div><div id="trackChannelGroups" className="track-channel-groups"></div></div>
                  </details>
                </section>
                </div>
              </div>
            </section>
  );
}
