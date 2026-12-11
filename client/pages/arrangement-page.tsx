import { ChannelDisclosure,ChannelBody } from "../workspace-channel";
import { ArrangementAudioPanel,ArrangementAudioTabs,ArrangementScroller,ArrangementTimelineSurface,ArrangementPlayhead } from "../arrangement-surface";
import { WorkspacePanel } from "../workspace-location";
export function ArrangementPage() {
  return (
            <WorkspacePanel page="arrangement" className="arrangement-view" aria-labelledby="arrangementTitle">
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
                    <span data-audio-control="nightPocketStatus" style={{display:"contents"}} />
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
                    <span data-audio-control="afterglowDriveStatus" style={{display:"contents"}} />
                  </div>
                </section>
                <div id="hongKongSessionHost"></div>
              </details>

              <div className="arrangement-transport-deck">
                <header className="arrangement-toolbar">
                  <div className="arrangement-transport">
                    <span data-audio-control="arrangeReturnStart" style={{display:"contents"}} />
                    <span data-audio-control="arrangePlayBtn" style={{display:"contents"}} />
                    <div className="arrangement-time-readout" id="arrangementReadoutHost"></div>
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
                  <div className="arrangement-summary" id="arrangementSummaryHost"></div>
                </header>

              <div id="arrangementSectionControls">
                <div className="arrangement-loop-row">
                  <span data-audio-control="arrangementLoopBtn" style={{display:"contents"}} />
                  <span data-audio-control="sectionPlayback" style={{display:"contents"}} />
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
                  <div className="track-layout-tools"><span data-audio-control="aiTrackSelectTool" style={{display:"contents"}} /><span id="timelineEditActions" style={{display:"contents"}}></span><span data-audio-control="clearAllArrangementTracks" style={{display:"contents"}} /><span data-audio-control="aiTrackScope" style={{display:"contents"}} /><label><input id="arrangementMoveSnap" type="checkbox" defaultChecked /> 移动吸附 1/16 音符</label><span id="trackLayoutStatusHost" style={{display:"contents"}} /></div>
                  <div className="timeline-utility-shortcuts" role="group" aria-label="音频与素材工具">
                    <span id="timelinePanelButtons" style={{display:"contents"}}><ArrangementAudioTabs /></span>
                  </div>
                </header>
                <div className="timeline-utility-panels">
              <section className="arrangement-audio-tools" aria-label="音频工具">
              <ArrangementAudioPanel className="transcription-panel" id="transcriptionPanel" />
              <ArrangementAudioPanel className="transcription-panel" id="stemPanel" />
              </section>
                <section className="material-library" id="arrangementLibrary" aria-label="编曲素材库">
                  <ArrangementAudioPanel id="materialLibraryDetails">
                    <summary><span><b>素材库房</b><small>从创作台带来的声音，随时再用</small></span><span className="material-count"><span data-audio-control="materialCount" style={{display:"contents"}} /> 段素材 ▾</span></summary>
                    <div className="material-library-body">
                      <div className="material-library-tools"><label className="sr-only" htmlFor="materialSearch">搜索素材</label><span data-audio-control="materialSearch" style={{display:"contents"}} /><span data-audio-control="materialImportBtn" style={{display:"contents"}} /><span data-audio-control="materialImportInput" style={{display:"contents"}} /><span data-audio-control="materialTrashToggle" style={{display:"contents"}} /></div>
                      <div id="materialList" className="material-list"></div><div data-audio-control="materialEmpty" style={{display:"contents"}} />
                      <div className="material-selection"><span data-audio-control="materialSelection" style={{display:"contents"}} /><div><span data-audio-control="materialPreviewOriginal" style={{display:"contents"}} /><span data-audio-control="materialToMidi" style={{display:"contents"}} /><span data-audio-control="materialPreviewMelody" style={{display:"contents"}} /><span data-audio-control="materialExportBtn" style={{display:"contents"}} /><span data-audio-control="materialRemoveBtn" style={{display:"contents"}} /></div><span data-audio-control="materialOriginalAudio" style={{display:"contents"}} /></div>
                      <div className="material-insert-controls">
                        <label>放入内容<span data-audio-control="materialInsertMode" style={{display:"contents"}} /></label>
                        <label>目标音轨<span data-audio-control="materialInsertTarget" style={{display:"contents"}} /></label>
                        <label>放入位置<span data-audio-control="materialInsertAt" style={{display:"contents"}} /></label>
                        <label>第几小节<span data-audio-control="materialInsertBar" style={{display:"contents"}} /></label>
                        <label className="inline-check"><span data-audio-control="materialUseTimbre" style={{display:"contents"}} /> 使用素材音色</label>
                        <span data-audio-control="materialInsertBtn" style={{display:"contents"}} /><span data-audio-control="materialUndoInsert" style={{display:"contents"}} />
                      </div>
                      <div id="placedAudioClips" className="placed-audio-clips" aria-label="当前音轨的原声片段"></div>
                      <div data-audio-control="materialStorageNote" style={{display:"contents"}} />
                    </div>
                  </ArrangementAudioPanel>
                </section>
                </div>
                <ArrangementScroller>
                  <aside className="arrangement-track-side">
                    <div className="arrangement-ruler-head">
                      <span>音轨</span>
                      <small>拖动排序 · FX 调音</small>
                    </div>
                    <div className="arrangement-track-headers" id="arrangementTrackHeaders"></div>
                  </aside>
                  <ArrangementTimelineSurface>
                    <div className="arrangement-ruler" id="arrangementRuler" title="点击或拖动时间尺定位"></div>
                    <div className="arrangement-lanes" id="arrangementLanes"></div>
                    <ArrangementPlayhead />
                    <span data-audio-control="arrangementEmptyAddBtn" style={{display:"contents"}} />
                  </ArrangementTimelineSurface>
                </ArrangementScroller>

                <span id="trackRegionMenuHost" style={{display:"contents"}} />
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
                  <span id="inlineRollEmptyHost" style={{display:"contents"}} />
                </section>
              </section>
              <section className="arrangement-utility" aria-label="录制与素材工具">
                <section className="performance-panel" aria-label="分轨键盘录制">
                  <div className="performance-heading"><div><h2>分轨录制</h2></div><span data-audio-control="performanceStatus" style={{display:"contents"}} /></div>
                  <div className="performance-controls">
                    <span data-audio-control="midiConnect" style={{display:"contents"}} />
                    <div data-audio-control="recordingOptions" style={{display:"contents"}} />
                  </div>
                  <div className="performance-actions">
                    <span data-audio-control="arrangeRecordBtn" style={{display:"contents"}} />
                    <span data-audio-control="arrangeCancelTakeBtn" style={{display:"contents"}} />
                    <span data-audio-control="arrangeUndoTakeBtn" style={{display:"contents"}} />
                    <span data-audio-control="arrangeOpenLibraryBtn" style={{display:"contents"}} />
                    <span data-audio-control="arrangeExportBtn" style={{display:"contents"}} />
                    <div data-audio-control="arrangeOctaves" style={{display:"contents"}} />
                  </div>
                  <div id="performancePlayArea" tabIndex={0} aria-label="编曲键盘与打击垫">
                    <div data-audio-control="performanceKeyboardHosts" style={{display:"contents"}} />
                  </div>
                  <span data-audio-control="drumSequencer" style={{display:"contents"}} />
                  <p className="performance-hint">A W S E D F T G Y H U J K 弹奏 · Z / X 切换八度 · R 开始 / 停止录制 · 按住延音，松开结束音符 · 支持和弦。录好后换一条轨，继续叠加。</p>
                </section>

                <footer className="arrangement-footer">
                  <p><i></i> <span data-audio-control="arrangementFooterStorage" style={{display:"contents"}} /></p>
                  <span data-audio-control="arrangeBackStudioBtn" style={{display:"contents"}} />
                </footer>
              </section>
                <div className="arrangement-inspector">
                <div id="arrangementAssistantDock">
                <div id="assistantSidebarHost" style={{display:"contents"}} />
                </div>
                <section className="track-channel-panel" id="trackChannelPanel" aria-label="音轨通道处理">
                  <ChannelDisclosure><summary><span><b>音轨通道</b><span data-audio-control="trackChannelName" style={{display:"contents"}} /></span><span data-audio-control="trackChannelMeter" style={{display:"contents"}} /></summary>
                    <ChannelBody>
                      <div className="track-channel-pages" role="group" aria-label="通道参数分类">
                        <span data-audio-control="channelPages" style={{display:"contents"}} />
                      </div>
                      <div className="track-channel-toolbar"><label>当前音轨<span data-audio-control="trackChannelSelect" style={{display:"contents"}} /></label><label data-channel-category="basic">素材起点（拍）<span data-audio-control="trackChannelPosition" style={{display:"contents"}} /></label><label data-channel-category="basic"><span data-audio-control="channel-bypass" style={{display:"contents"}} /> 旁路通道处理</label><span data-audio-control="trackChannelReset" style={{display:"contents"}} /></div>
                    <div className="channel-visuals" data-channel-category="eq">
                      <figure><figcaption>EQ 频率响应</figcaption><canvas id="channelEqResponse" width="480" height="130" role="img" aria-label="所选音轨的 EQ 频率响应"></canvas></figure>
                      <figure><figcaption>输出波形</figcaption><canvas id="channelWaveform" width="480" height="110" role="img" aria-label="所选音轨的实时输出波形"></canvas></figure>
                    </div><div className="track-channel-switches"><label data-channel-category="eq">滤波类型<span data-audio-control="channel-filterType" style={{display:"contents"}} /></label><label data-channel-category="compressor"><span data-audio-control="channel-compressor" style={{display:"contents"}} /> 启用压缩器</label><small>滤波、EQ、压缩和声像可边播放边调整；MIDI、采样乐器和原声录音均经过通道处理。</small></div><div id="trackChannelGroups" className="track-channel-groups"></div></ChannelBody>
                  </ChannelDisclosure>
                </section>
                </div>
              </div>
            </WorkspacePanel>
  );
}
