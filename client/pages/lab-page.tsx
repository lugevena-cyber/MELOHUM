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
                <input id="labInstrumentSearch" type="search" placeholder="搜索乐器" autoComplete="off" />
                <label className="sr-only" htmlFor="labInstrumentFamily">乐器类别</label>
                <select id="labInstrumentFamily">
                  <option value="all">全部乐器</option>
                  <option value="keys">键盘与槌击</option>
                  <option value="strings">吉他与弦乐</option>
                  <option value="bass">贝斯</option>
                  <option value="winds">管乐</option>
                  <option value="synth">合成器</option>
                  <option value="drums">鼓组</option>
                  <option value="other">其他</option>
                </select>
                <output id="labInstrumentCount" role="status"></output>
              </div>
              <div className="lab-instrument-list" id="labInstrumentList" role="group" aria-label="选择内置乐器"></div>
            </details>
            <details className="lab-rack-drawer" id="labDx7Drawer" name="lab-rack" hidden>
              <summary><strong>DX7 原厂库</strong><span id="labDx7Selection"></span><small>FM 电钢琴、铜管、弦乐、贝斯与合成器</small></summary>
              <div className="dx7-lab-controls">
                <label htmlFor="dx7LabBank">音色库</label>
                <div className="lab-bank-field"><select id="dx7LabBank"></select></div>
                <label className="sr-only" htmlFor="dx7LabSearch">搜索 DX7 音色</label>
                <input type="search" id="dx7LabSearch" placeholder="搜索音色" autoComplete="off" />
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
              <button className="lab-reset" id="labResetBtn" type="button">重置参数</button>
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
                <label>主音 <select id="labTonic" aria-label="实验室主音"></select></label>
                <label>调式 <select id="labScaleMode" aria-label="实验室调式"><option value="major">自然大调</option><option value="minor">自然小调</option><option value="dorian">多利亚</option><option value="chromatic">半音阶</option></select></label>
                <label>音域 <select id="labOctave" aria-label="演奏键盘音域"></select></label>
              </div>
              <div className="piano-keyboard" id="labKeyboard"></div>
              <div className="lab-chord-guide" id="labChordGuide">
                <label>和弦指法 <select id="labChordShape" aria-label="和弦指法"><option value="">请选择和弦</option><optgroup label="三和弦"><option value="major">大三</option><option value="minor">小三</option><option value="dim">减三</option><option value="aug">增三</option></optgroup><optgroup label="七和弦"><option value="7">属七</option><option value="m7">小七</option><option value="maj7">大七</option><option value="mMaj7">小大七</option><option value="m7b5">半减七</option><option value="dim7">减七</option></optgroup></select></label>
                <output id="labChordName"></output>
                <button type="button" className="outline-action" id="labChordPlay" disabled>试听和弦</button>
              </div>
            </div>

            <footer className="lab-transport">
              <button className="outline-action" type="button" data-midi-connect="">连接 MIDI 键盘</button>
              <button className="lab-play-button" id="labArpBtn" type="button">
                <span>
                  <svg viewBox="0 0 22 22" aria-hidden="true"><path d="m7 4 11 7-11 7V4Z" /></svg>
                </span>
                <span>
                  <strong>试听琶音</strong>
                  <small>SPACE</small>
                </span>
              </button>
              <div className="lab-now-playing">
                <span id="labStatusText">等待你的第一次触碰</span>
                <div className="lab-mini-meter"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
              </div>
              <button className="lab-save" id="labSavePresetBtn" type="button">
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M4 3.5h10.5l1.5 1.5v11H4v-12.5ZM7 3.5v4h6v-4M7 16v-5h6v5" />
                </svg>
                保存音色
              </button>
            </footer>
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
              录音名称 <input id="labRecordingName" type="text" maxLength={60} autoComplete="off" />
            </label>
            <div className="lab-recording-actions">
              <button className="solid-action" type="button" id="labRecordButton" aria-pressed="false">开始录音</button>
              <button className="outline-action" type="button" id="labSaveRecording" hidden>保存到编曲素材库</button>
              <a className="outline-action" id="labDownloadRecording" hidden>下载录音</a>
              <button className="outline-action" type="button" id="labDiscardRecording" hidden>清除录音预览</button>
              <button className="outline-action" type="button" id="labDownloadMidi" hidden>下载 MIDI</button>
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
              <input id="attackControl" type="range" min="5" max="1200" defaultValue="28" />
            </label>
            <label className="lab-slider">
              <span><b>衰减</b><output id="decayValue">260 ms</output></span>
              <input id="decayControl" type="range" min="20" max="2000" defaultValue="260" />
            </label>
            <label className="lab-slider">
              <span><b>持续</b><output id="sustainValue">42%</output></span>
              <input id="sustainControl" type="range" min="5" max="100" defaultValue="42" />
            </label>
            <label className="lab-slider">
              <span><b>释音</b><output id="releaseValue">700 ms</output></span>
              <input id="releaseControl" type="range" min="80" max="3500" defaultValue="700" />
            </label>
          </div>

          <div className="control-section">
            <span className="control-section-title">声音质地 <b>TEXTURE</b></span>
            <label className="lab-slider">
              <span><b>亮度</b><output id="brightnessValue">2.8 kHz</output></span>
              <input id="brightnessControl" type="range" min="300" max="9000" defaultValue="2800" />
            </label>
            <label className="lab-slider">
              <span><b>空间</b><output id="spaceValue">18%</output></span>
              <input id="spaceControl" type="range" min="0" max="100" defaultValue="18" />
            </label>
            <label className="lab-slider">
              <span><b>驱动</b><output id="driveValue">12%</output></span>
              <input id="driveControl" type="range" min="0" max="100" defaultValue="12" />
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
