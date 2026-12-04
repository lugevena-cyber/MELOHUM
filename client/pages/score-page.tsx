export function ScorePage() {
  return (
    <section className="view-panel score-workspace" id="scoreView" aria-labelledby="scoreTitle" hidden>
      <header className="score-header">
        <div>
          <h1 id="scoreTitle">智能乐谱</h1>
          <p>写简谱或五线谱，也可导入音频、MIDI、MusicXML、乐谱图片或 PDF。</p>
        </div>
        <div className="score-tools">
          <button id="scoreWrite" type="button" className="score-primary" aria-pressed="false">写乐谱</button>
          <button id="scoreOpen" type="button">导入文件</button>
        </div>
        <input id="scoreFile" type="file" accept=".png,.jpg,.jpeg,.pdf,.musicxml,.xml,.mid,.midi,.mp3,.wav,.m4a,image/png,image/jpeg,application/pdf,application/vnd.recordare.musicxml+xml,audio/midi,audio/mpeg,audio/wav,audio/mp4" hidden />
        <input id="scoreAudioFile" type="file" accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4" hidden />
      </header>
      <p id="scoreStatus" role="status" aria-live="polite" hidden></p>
      <div id="scorePlayback" className="score-transport">
        <div id="scorePlaybackControls" className="score-tools" hidden>
          <button id="scorePlay" type="button" className="score-primary" disabled>播放</button>
          <button id="scoreStop" type="button" disabled>停止</button>
          <label><input id="scoreLoop" type="checkbox" /> 循环</label>
          <label>乐器 <select id="scoreInstrument"><option value="piano">三角钢琴</option><option value="brightpiano">明亮钢琴</option><option value="warmpiano">柔和钢琴</option><option value="electric">电吉他</option><option value="bass">电贝斯</option></select></label>
          <label>速度 <select id="scoreRate" defaultValue="1"><option value=".5">50%</option><option value=".75">75%</option><option value="1">100%</option><option value="1.25">125%</option><option value="1.5">150%</option></select></label>
          <label>移调 <input id="scoreTranspose" type="number" min="-12" max="12" step="1" defaultValue="0" aria-label="移调半音数" /></label>
        </div>
        <div className="score-tools">
          <label id="scoreTempoField" hidden>起始速度 <input id="scoreTempo" type="number" min="10" max="400" step="1" placeholder="BPM" /></label>
          <button id="scoreImport" type="button" disabled hidden>加入编曲台</button>
          <button id="scoreOpenAudio" type="button">导入音频</button>
          <details id="scoreExportMenu" className="score-export-menu" hidden>
            <summary>导出乐谱</summary>
            <div className="score-tools">
              <button id="scoreXmlExport" type="button" disabled>MusicXML</button>
              <button id="scorePrint" type="button" disabled>打印 / 存为 PDF</button>
              <button id="scoreMidi" type="button" disabled>下载 MIDI</button>
            </div>
          </details>
          <output id="scorePosition" aria-label="播放进度"></output>
        </div>
        <p id="scorePlaybackStatus" role="status" hidden></p>
      </div>
      <div id="scoreWritingTools" className="score-writer-tools score-tools" hidden>
        <label>谱名 <input id="scoreWritingTitle" maxLength={100} defaultValue="未命名钢琴谱" /></label>
        <label>作曲人 <input id="scoreWritingComposer" maxLength={100} placeholder="可选" /></label>
        <label>作词人 <input id="scoreWritingLyricist" maxLength={100} placeholder="可选" /></label>
        <label>表情术语 <input id="scoreWritingExpression" maxLength={40} placeholder="如：欢快地" /></label>
        <label>调号 <select id="scoreWritingKey"></select></label>
        <label>谱表 <select id="scoreWritingHand"><option value="right">右手 · 高音谱表</option><option value="left">左手 · 低音谱表</option></select></label>
        <label>拍号 <input id="scoreWritingBeats" type="number" min="1" max="16" defaultValue="4" aria-label="每小节拍数" /> / <select id="scoreWritingUnit" aria-label="拍号分母" defaultValue="4"><option>2</option><option>4</option><option>8</option><option>16</option></select></label>
        <label>速度 <input id="scoreWritingTempo" type="number" min="30" max="300" defaultValue="96" aria-label="速度 BPM，以四分音符为单位" /> BPM</label>
        <label>时值 <select id="scoreWritingLength" defaultValue="4"><option value="16">全音符</option><option value="8">二分音符</option><option value="4">四分音符</option><option value="2">八分音符</option><option value="1">十六分音符</option><option value=".5">三十二分音符</option></select></label>
        <button id="scoreWritingRecord" type="button" aria-pressed="false">● 实时录制</button>
        <button id="scoreMetronome" type="button" aria-pressed="false">节拍器</button>
        <button id="scoreWritingRest" type="button">录入休止符</button>
        <button id="scoreWritingUndo" type="button" disabled>撤销录入</button>
        <button id="scoreWritingClear" type="button" disabled>删除全曲</button>
        <output id="scoreWritingPosition" aria-live="polite"></output>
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
              <button id="scoreStaffFormat" type="button" aria-pressed="true">五线谱</button>
              <button id="scoreNumberedFormat" type="button" aria-pressed="false">简谱</button>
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
              <button id="scoreAudioRecognize" type="button" className="score-primary">识别音符</button>
            </div>
            <p>在设备上识别前 45 秒。请按原曲填写速度；调号、拍号需对照原曲校对。</p>
          </div>
            <button id="scoreAttach" type="button" hidden>打开对应 MusicXML</button>
            <input id="scoreXmlAttachment" type="file" accept=".musicxml,.xml" hidden />
          </header>
          <div id="scoreRecognition" className="score-recognition" hidden>
            <div className="score-tools">
              <label>谱型 <select id="scoreRecognitionType"><option value="auto">自动判断</option><option value="staff">五线谱</option><option value="numbered">简谱</option></select></label>
              <button id="scoreRecognize" className="score-primary" type="button">识别当前页</button>
            </div>
            <p>识别会将当前图片或 PDF 页发送给视觉服务。结果请对照原谱校对。</p>
            <p id="scoreRecognitionStatus" role="status" hidden></p>
            <ul id="scoreRecognitionNotes" hidden></ul>
          </div>
          <p id="scoreDigitalEmpty">打开 MusicXML 即可显示五线谱。</p>
          <div id="scoreNotationTools" className="score-tools score-notation-tools" role="group" aria-label="数字乐谱工具" hidden>
            <button id="scoreNotationPlay" type="button" className="score-primary" disabled>播放</button>
            <button id="scoreNotationStop" type="button" disabled>停止</button>
            <button id="scoreNotationMetronome" type="button" aria-pressed="false" disabled>节拍器</button>
            <label id="scorePreviewTempoField" hidden>起始速度 <input id="scorePreviewTempo" type="number" min="10" max="400" step="1" aria-label="数字乐谱起始 BPM" /> BPM</label>
            <button id="scoreNotationUndo" type="button" disabled>撤销</button>
            <button id="scoreNotationRedo" type="button" disabled>重做</button>
            <button id="scoreNotationZoomOut" type="button" aria-label="缩小数字乐谱">−</button>
            <button id="scoreNotationFit" type="button" aria-label="数字乐谱适应窗口" title="重置为适应窗口">适应窗口</button>
            <button id="scoreNotationZoomIn" type="button" aria-label="放大数字乐谱">＋</button>
            <button id="scoreNotationPan" type="button" aria-pressed="false">拖动</button>
            <p id="scoreNotationStatus" role="status" hidden></p>
          </div>
          <div id="scoreNotation" className="score-notation" role="region" tabIndex={0} aria-label="数字五线谱" hidden></div>
          <details id="scoreEdit" className="score-meta" hidden>
            <summary>纠正音高</summary>
            <div className="score-edit">
              <label>声部 <select id="scoreEditPart"></select></label>
              <label>小节 <select id="scoreEditMeasure"></select></label>
              <label>音符 <select id="scoreEditNote"></select></label>
              <label>书写音高 <input id="scoreEditPitch" type="text" aria-label="书写音高，例如 F#4 或 Bb3" placeholder="例如 F#4" maxLength={5} /></label>
              <button id="scoreEditAudition" type="button">试听此音</button>
              <button id="scoreEditApply" type="button">应用音高</button>
              <output id="scoreEditStatus" role="status"></output>
            </div>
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
