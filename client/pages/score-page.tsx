export function ScorePage() {
  return (
    <section className="view-panel score-workspace" id="scoreView" aria-labelledby="scoreTitle" hidden>
      <header className="score-header">
        <div>
          <h1 id="scoreTitle">智能乐谱</h1>
          <p>写简谱或五线谱，也可导入音频、MIDI、MusicXML、乐谱图片或 PDF。</p>
        </div>
        <div className="score-tools">
          <span id="scoreWriteHost" style={{display:"contents"}}></span>
          <button id="scoreOpen" type="button">导入文件</button><span id="scoreUndoFileHost" style={{display:"contents"}}></span>
        </div>
        <input id="scoreFile" type="file" accept=".png,.jpg,.jpeg,.pdf,.musicxml,.xml,.mid,.midi,.mp3,.wav,.m4a,image/png,image/jpeg,application/pdf,application/vnd.recordare.musicxml+xml,audio/midi,audio/mpeg,audio/wav,audio/mp4" hidden />
        <input id="scoreAudioFile" type="file" accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4" hidden />
      </header>
      <div id="scoreImportStatusHost"></div>
      <div id="scorePlayback" className="score-transport">
        <div id="scorePlaybackControls" className="score-tools" hidden>
          <span id="scoreTransportHost" style={{display:"contents"}}></span>
          <span id="scorePreferencesHost" style={{display:"contents"}}></span>
        </div>
        <div className="score-tools">
          <label id="scoreTempoField" hidden>起始速度 <input id="scoreTempo" type="number" min="10" max="400" step="1" placeholder="BPM" /></label>
          <span id="scoreImportHost" style={{display:"contents"}}></span>
          <button id="scoreOpenAudio" type="button">导入音频</button>
          <details id="scoreExportMenu" className="score-export-menu" hidden>
            <summary>导出乐谱</summary>
            <div className="score-tools">
              <span id="scoreXmlExportHost" style={{display:"contents"}}></span>
              <span id="scorePrintHost" style={{display:"contents"}}></span>
              <span id="scoreMidiHost" style={{display:"contents"}}></span>
            </div>
          </details>
          <output id="scorePosition" aria-label="播放进度"></output>
        </div>
        <p id="scorePlaybackStatus" role="status" hidden></p>
      </div>
      <div id="scoreWritingTools" className="score-writer-tools score-tools" hidden>
        <span id="scoreWritingFields" style={{display:"contents"}}></span>
        <span id="scoreRecordHost" style={{display:"contents"}}></span>
        <span id="scoreMetroHost" style={{display:"contents"}}></span>
        <span id="scoreWritingActions" style={{display:"contents"}}></span>
      </div>
      <div className="score-columns">
        <section className="score-panel" id="scoreOriginalPanel" aria-labelledby="scoreOriginalTitle">
          <header className="score-panel-header">
            <h2 id="scoreOriginalTitle">原始乐谱</h2>
            <div className="score-tools" id="scoreTools" hidden>
              <button type="button" id="scorePrevious" aria-label="上一页">‹</button>
              <output id="scorePageNumber" aria-label="页码"></output>
              <button type="button" id="scoreNext" aria-label="下一页">›</button>
              <button type="button" id="scoreZoomOut" aria-label="缩小">−</button>
              <button type="button" id="scoreFit" title="重置为适应窗口">适应窗口</button>
              <button type="button" id="scoreZoomIn" aria-label="放大原谱">＋</button>
              <button type="button" id="scoreOriginalPan" aria-pressed="false">拖动</button>
            </div>
          </header>
          <div className="score-viewport" id="scoreViewport" aria-label="原稿预览" tabIndex={0}>
            <p id="scoreEmpty">支持 PNG、JPG、JPEG、PDF、MusicXML、MIDI、MP3、WAV 和 M4A，单个文件最多 25 MB。</p>
            <audio id="scoreOriginalAudio" controls preload="metadata" hidden></audio>
            <img id="scoreImage" alt="上传的原始乐谱" hidden />
            <canvas id="scoreCanvas" aria-label="原始 PDF 乐谱" hidden></canvas>
            <pre id="scoreXml" aria-label="MusicXML 原文预览" hidden></pre>
          </div>
        </section>
        <section className="score-panel" aria-labelledby="scoreDigitalTitle">
          <header className="score-panel-header">
            <h2 id="scoreDigitalTitle">数字乐谱</h2>
          <div className="score-tools score-type-tools">
            <div id="scoreFormat" className="score-tools" role="group" aria-label="谱面格式" hidden>
            </div>
            <label>谱面字体 <select id="scoreFont"><option value="kai">楷体</option><option value="song">宋体</option><option value="sans">黑体</option></select></label>
            <label>字号 <select id="scoreFontSize" defaultValue="100"><option value="85">85%</option><option value="100">100%</option><option value="115">115%</option><option value="130">130%</option><option value="150">150%</option></select></label>
            <details id="scoreCreditFonts" className="score-export-menu" hidden>
              <summary>标题与署名字体</summary>
              <div className="score-tools">
                <label>谱名 <select id="scoreTitleFont"></select></label>
                <label>作曲 <select id="scoreComposerFont"></select></label>
                <label>作词 <select id="scoreLyricistFont"></select></label>
              </div>
            </details>
          </div>
          <div id="scoreAudioImport" className="score-recognition" hidden>
            <div className="score-tools">
              <label>识别方式 <select id="scoreAudioMode"><option value="quick">主旋律</option><option value="poly">多音（含和弦）</option></select></label>
              <label>排谱速度 <input id="scoreAudioBpm" type="number" min="30" max="300" defaultValue="96" /> BPM</label>
              <span id="scoreAudioRecognizeHost" style={{display:"contents"}}></span>
            </div>
            <p>在设备上识别前 45 秒。请按原曲填写速度；调号、拍号需对照原曲校对。</p>
          </div>
            <span id="scoreAttachHost" style={{display:"contents"}}></span>
            <input id="scoreXmlAttachment" type="file" accept=".musicxml,.xml" hidden />
          </header>
          <div id="scoreRecognition" className="score-recognition" hidden>
            <div className="score-tools">
              <label>谱型 <select id="scoreRecognitionType"><option value="auto">自动判断</option><option value="staff">五线谱</option><option value="numbered">简谱</option></select></label>
              <span id="scoreRecognizeHost" style={{display:"contents"}}></span>
            </div>
            <p>识别会将当前图片或 PDF 页发送给视觉服务。结果请对照原谱校对。</p>
            <ul id="scoreRecognitionNotes" hidden></ul>
          </div>
          <p id="scoreDigitalEmpty">打开 MusicXML 即可显示五线谱。</p>
          <div id="scoreNotationTools" className="score-tools score-notation-tools" role="group" aria-label="数字乐谱工具" hidden>
            <span id="scoreNotationTransportHost" style={{display:"contents"}}></span>
            <label id="scorePreviewTempoField" hidden>起始速度 <input id="scorePreviewTempo" type="number" min="10" max="400" step="1" aria-label="数字乐谱起始 BPM" /> BPM</label>
            <button id="scoreNotationUndo" type="button" disabled>撤销</button>
            <button id="scoreNotationRedo" type="button" disabled>重做</button>
            <span id="scoreDigitalTools" style={{display:"contents"}}></span>
            <p id="scoreNotationStatus" role="status" hidden></p>
          </div>
          <div id="scoreNotation" className="score-notation" role="region" tabIndex={0} aria-label="数字五线谱" hidden></div>
          <details id="scoreEdit" className="score-meta" hidden>
            <summary>纠正音高</summary>
            <div className="score-edit" id="scorePitchCorrection"></div>
          </details>
          <details id="scoreFileInfo" className="score-meta" hidden>
            <summary>文件信息</summary>
            <div className="score-info">
              <dl id="scoreInfo" hidden></dl>
              <a id="scoreDownload" className="score-secondary" hidden>下载原文件</a>
            </div>
          </details>
        </section>
      </div>
      <section id="scoreKeyboardPanel" className="score-panel score-keyboard-panel" aria-labelledby="scoreKeyboardTitle" hidden>
        <header className="score-panel-header">
          <h2 id="scoreKeyboardTitle">钢琴键盘</h2>
          <div className="score-tools">
            <label><input id="scoreWritingInput" type="checkbox" defaultChecked /> 录入音符</label>
            <button id="scoreKeyboardLower" type="button" aria-label="键盘降低八度">− 八度</button>
            <button id="scoreKeyboardRaise" type="button" aria-label="键盘升高八度">＋ 八度</button>
            <output id="scoreKeyboardRange"></output>
          </div>
        </header>
        <p className="score-keyboard-help">电脑键盘 A S D F G H J K 弹白键，W E T Y U 弹黑键。也可以按住鼠标或手指扫过琴键。</p>
        <div id="scoreDegreeKeys" className="score-tools score-degree-keys" hidden></div>
        <div className="score-keyboard-scroll"><div id="scoreKeyboard" className="score-keyboard"></div></div>
      </section>
    </section>
  );
}
