export function LabPage() {
  return (
    <section className="view-panel production-workspace lab-view" id="labView" aria-labelledby="labTitle" hidden>
      <header className="lab-heading">
        <div>
          <h1 id="labTitle">音色实验室</h1>
          <p className="lede">浏览音色，用键盘或琶音试听，并实时调整声音参数。</p>
        </div>
      </header>

      <details className="lab-presets-section lab-preset-drawer">
        <summary>
          <strong>情绪预设</strong>
          <span id="labPresetSelection"></span>
        </summary>
        <div className="lab-preset-grid" id="labPresetGrid" role="group" aria-label="选择情绪预设"></div>
      </details>

      <section className="lab-deck">
        <aside className="lab-browser">
          <div className="lab-panel-heading">
            <span>乐器机架</span>
          </div>
          <div className="lab-rack-libraries">
            <details className="lab-rack-drawer" name="lab-rack" open>
              <summary><strong>内置乐器</strong><span id="labBuiltinSelection"></span><small>键盘、弦乐、管乐、贝斯、鼓组与合成器</small></summary>
              <div className="lab-instrument-filters">
                <label className="sr-only" htmlFor="labInstrumentSearch">搜索内置乐器</label>
                <span data-audio-control="labInstrumentSearch" style={{display:"contents"}} />
                <label className="sr-only" htmlFor="labInstrumentFamily">乐器类别</label>
                <span data-audio-control="labInstrumentFamily" style={{display:"contents"}} />
                <output id="labInstrumentCount" role="status"></output>
              </div>
              <div className="lab-instrument-list" id="labInstrumentList" role="group" aria-label="选择内置乐器"></div>
            </details>
            <details className="lab-rack-drawer" id="labDx7Drawer" name="lab-rack" hidden>
              <summary><strong>DX7 原厂库</strong><span id="labDx7Selection"></span><small>FM 电钢琴、铜管、弦乐、贝斯与合成器</small></summary>
              <div className="dx7-lab-controls">
                <label htmlFor="dx7LabBank">音色库</label>
                <div className="lab-bank-field"><span id="dx7LabBankHost" style={{display:"contents"}} /></div>
                <label className="sr-only" htmlFor="dx7LabSearch">搜索 DX7 音色</label>
                <span id="dx7LabSearchHost" style={{display:"contents"}} />
                <output id="dx7LabCount" role="status"></output>
              </div>
              <div className="lab-dx7-list" id="dx7LabVoices" role="group" aria-label="选择 DX7 音色"></div>
            </details>
          </div>
          <div id="labSamplePacks" className="lab-rack-libraries"></div>
          <div className="lab-browser-tip">
            <span>⌘</span>
            <p>白键 <b>A–K</b>，黑键 <b>W / E / T / Y / U</b><br />空格试听一段琶音</p>
          </div>
        </aside>

        <div className="lab-sound-column">
          <section className="lab-main">
            <header className="lab-main-heading">
              <div>
                <span id="labPresetName">夜航电吉他</span>
                <small id="labPresetMeta">ELECTRIC · WARM DRIVE</small>
              </div>
              <span data-audio-control="labResetBtn" style={{display:"contents"}} />
            </header>

            <div className="lab-scope">
              <canvas id="labCanvas" aria-label="实时音色波形"></canvas>
              <div className="scope-grid" aria-hidden="true"></div>
              <span className="scope-label">实时波形</span>
              <div className="lab-note-readout" id="labNoteReadout">
                <strong>—</strong>
                <span>PRESS A KEY</span>
              </div>
            </div>

            <div className="lab-keyboard-wrap">
              <div className="keyboard-hint">
                <span>演奏键盘</span>
                <label>主音 <span data-audio-control="labTonic" style={{display:"contents"}} /></label>
                <label>调式 <span data-audio-control="labScaleMode" style={{display:"contents"}} /></label>
                <label>音域 <span data-audio-control="labOctave" style={{display:"contents"}} /></label>
              </div>
              <div className="piano-keyboard" id="labKeyboard"></div>
              <div className="lab-chord-guide" id="labChordGuide">
                <label>和弦指法 <span data-audio-control="labChordShape" style={{display:"contents"}} /></label>
                <output id="labChordName"></output>
                <span data-audio-control="labChordPlay" style={{display:"contents"}} />
              </div>
            </div>

            <footer className="lab-transport">
              <span data-audio-control="midiConnect" style={{display:"contents"}} />
              <span data-audio-control="labArpBtn" style={{display:"contents"}} />
              <div className="lab-now-playing">
                <span id="labStatusText">等待你的第一次触碰</span>
                <div className="lab-mini-meter"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
              </div>
              <span data-audio-control="labSavePresetBtn" style={{display:"contents"}} />
            <span id="labUseInArrangementHost" style={{display:"contents"}} /></footer>
          </section>

          <div className="lab-saved-workspace">
            <section className="my-patches-section">
            <div className="my-patches-heading">
              <div>
                <p className="eyebrow"><span>MY SOUNDS</span> / SAVED PATCHES</p>
                <h2>我的音色</h2>
              </div>
              <p>保存后的音色会出现在编曲台“我的音色”分组中，可分轨录制；未登录时保存在本机。</p>
            </div>
            <div className="my-patch-grid" id="myPatchGrid"></div>
            <div className="my-patch-empty" id="myPatchEmpty">
              还没有保存的音色。调整上方参数后，点击“保存音色”。
            </div>
            </section>
            <section className="lab-recording" aria-labelledby="labRecordingTitle">
            <h2 id="labRecordingTitle">即兴录音</h2>
            <p>录下实验室的声音。弹奏键盘时，同时记录可编辑的 MIDI 音符。</p>
            <label className="lab-recording-name" id="labRecordingNameField" hidden>
              录音名称 <span data-audio-control="labRecordingName" style={{display:"contents"}} />
            </label>
            <div className="lab-recording-actions">
              <span data-audio-control="labRecordButton" style={{display:"contents"}} />
              <span data-audio-control="labSaveRecording" style={{display:"contents"}} />
              <a className="outline-action" id="labDownloadRecording" hidden>下载录音</a>
              <span data-audio-control="labDiscardRecording" style={{display:"contents"}} />
              <span data-audio-control="labDownloadMidi" style={{display:"contents"}} />
            </div>
            <audio id="labRecordingPlayer" aria-label="试听即兴录音" controls hidden></audio>
            <output id="labRecordingStatus" role="status"></output>
            </section>
          </div>
            </div>
        <aside className="lab-controls">
          <div className="lab-panel-heading">
            <span>声音塑形</span>
            <small>ENVELOPE &amp; TONE</small>
          </div>

          <div className="control-section">
            <span className="control-section-title">音量包络 <b>ADSR</b></span>
            <label className="lab-slider">
              <span><b>起音</b><output id="attackValue">28 ms</output></span>
              <span data-audio-control="attackControl" style={{display:"contents"}} />
            </label>
            <label className="lab-slider">
              <span><b>衰减</b><output id="decayValue">260 ms</output></span>
              <span data-audio-control="decayControl" style={{display:"contents"}} />
            </label>
            <label className="lab-slider">
              <span><b>持续</b><output id="sustainValue">42%</output></span>
              <span data-audio-control="sustainControl" style={{display:"contents"}} />
            </label>
            <label className="lab-slider">
              <span><b>释音</b><output id="releaseValue">700 ms</output></span>
              <span data-audio-control="releaseControl" style={{display:"contents"}} />
            </label>
          </div>

          <div className="control-section">
            <span className="control-section-title">声音质地 <b>TEXTURE</b></span>
            <label className="lab-slider">
              <span><b>亮度</b><output id="brightnessValue">2.8 kHz</output></span>
              <span data-audio-control="brightnessControl" style={{display:"contents"}} />
            </label>
            <label className="lab-slider">
              <span><b>空间</b><output id="spaceValue">18%</output></span>
              <span data-audio-control="spaceControl" style={{display:"contents"}} />
            </label>
            <label className="lab-slider">
              <span><b>驱动</b><output id="driveValue">12%</output></span>
              <span data-audio-control="driveControl" style={{display:"contents"}} />
            </label>
          </div>

          <div className="lab-params-note">
            <span>实验小贴士</span>
            <p>把弦乐的“起音”拉长，会有更辽阔的呼吸感；合成器提高“驱动”则会得到更明亮的边缘。</p>
          </div>
        </aside>
      </section>

    </section>
  );
}
