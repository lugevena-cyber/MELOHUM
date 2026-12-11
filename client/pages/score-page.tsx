import { ScoreInput,ScoreSelect,useScoreTypography } from "../score-settings";
import { useLayoutEffect } from "react";
import { refreshWorkspaceCommands } from "../workspace-command";
import { WorkspacePanel } from "../workspace-location";
import { ScoreEmpty,ScoreFileDetails,ScoreNotice,ScorePosition,ScoreSourcePreview,useScorePresentation } from "../score-presentation";

export function ScorePage() {
  return <WorkspacePanel page="score" className="score-workspace" aria-labelledby="scoreTitle"><ScorePageContent /></WorkspacePanel>;
}

export function ScorePageContent() {
  const writing=useScorePresentation(state=>state.writing);
  const numbered=useScorePresentation(state=>state.numbered);
  const available=useScorePresentation(state=>state.available);
  const renderedFormat=useScorePresentation(state=>state.renderedFormat);
  const notationTools=useScorePresentation(state=>state.notationTools);
  const canCorrectPitch=useScorePresentation(state=>state.canCorrectPitch);
  const showManualTempo=useScorePresentation(state=>state.showManualTempo);
  const keyboardRange=useScorePresentation(state=>state.keyboardRange);
  const sourceType=useScorePresentation(state=>state.file?.type);
  useLayoutEffect(refreshWorkspaceCommands,[writing,available,notationTools,sourceType]);
  const typography=useScoreTypography();
  const {notationWidth,notationZoom}=useScorePresentation(state=>state.geometry);
  const visual=sourceType==="image"||sourceType==="pdf";
  return (
    <>
      <header className="score-header">
        <div>
          <h1 id="scoreTitle">智能乐谱</h1>
          <p>写简谱或五线谱，也可导入音频、MIDI、MusicXML、乐谱图片或 PDF。</p>
        </div>
        <div className="score-tools">
          <span id="scoreWriteHost" style={{display:"contents"}}></span>
          <span data-audio-control="scoreOpen" style={{display:"contents"}} /><span id="scoreUndoFileHost" style={{display:"contents"}}></span>
        </div>
        <span data-audio-control="scoreFile" style={{display:"contents"}} />
        <span data-audio-control="scoreAudioFile" style={{display:"contents"}} />
      </header>
      <div id="scoreImportStatusHost"></div>
      <div id="scorePlayback" className="score-transport">
        <div id="scorePlaybackControls" className="score-tools" hidden={!available}>
          <span id="scoreTransportHost" style={{display:"contents"}}></span>
          <span id="scorePreferencesHost" style={{display:"contents"}}></span>
        </div>
        <div className="score-tools">
          <label id="scoreTempoField" hidden={!showManualTempo}>起始速度 <span data-audio-control="scoreTempo" style={{display:"contents"}} /></label>
          <span id="scoreImportHost" style={{display:"contents"}}></span>
          <span data-audio-control="scoreOpenAudio" style={{display:"contents"}} />
          <details id="scoreExportMenu" className="score-export-menu" hidden={!available}>
            <summary>导出乐谱</summary>
            <div className="score-tools">
              <span id="scoreXmlExportHost" style={{display:"contents"}}></span>
              <span id="scorePrintHost" style={{display:"contents"}}></span>
              <span id="scoreMidiHost" style={{display:"contents"}}></span>
            </div>
          </details>
          <ScorePosition />
        </div>
        <ScoreNotice />
      </div>
      <div id="scoreWritingTools" className="score-writer-tools score-tools" hidden={!writing}>
        <span id="scoreWritingFields" style={{display:"contents"}}></span>
        <span id="scoreRecordHost" style={{display:"contents"}}></span>
        <span id="scoreMetroHost" style={{display:"contents"}}></span>
        <span id="scoreWritingActions" style={{display:"contents"}}></span>
      </div>
      <div className="score-columns">
        <section className="score-panel" id="scoreOriginalPanel" aria-labelledby="scoreOriginalTitle" hidden={writing}>
          <header className="score-panel-header">
            <h2 id="scoreOriginalTitle">原始乐谱</h2>
            <div className="score-tools" id="scoreTools" hidden={!visual}>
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
            <ScoreSourcePreview />
          </div>
        </section>
        <section className="score-panel" aria-labelledby="scoreDigitalTitle">
          <header className="score-panel-header">
            <h2 id="scoreDigitalTitle">数字乐谱</h2>
          <div className="score-tools score-type-tools">
            <div id="scoreFormat" className="score-tools" role="group" aria-label="谱面格式" hidden={!writing}>
            </div>
            <label>谱面字体 <span data-audio-control="scoreFont" style={{display:"contents"}} /></label>
            <label>字号 <span data-audio-control="scoreFontSize" style={{display:"contents"}} /></label>
            <details id="scoreCreditFonts" className="score-export-menu" hidden={!writing}>
              <summary>标题与署名字体</summary>
              <div className="score-tools">
                <label>谱名 <span data-audio-control="scoreTitleFont" style={{display:"contents"}} /></label>
                <label>作曲 <span data-audio-control="scoreComposerFont" style={{display:"contents"}} /></label>
                <label>作词 <span data-audio-control="scoreLyricistFont" style={{display:"contents"}} /></label>
              </div>
            </details>
          </div>
          <div id="scoreAudioImport" className="score-recognition" hidden={sourceType!=="audio"}>
            <div className="score-tools">
              <label>识别方式 <ScoreSelect field="scoreAudioMode"><option value="quick">主旋律</option><option value="poly">多音（含和弦）</option></ScoreSelect></label>
              <label>排谱速度 <ScoreInput field="scoreAudioBpm" type="number" min="30" max="300" /> BPM</label>
              <span id="scoreAudioRecognizeHost" style={{display:"contents"}}></span>
            </div>
            <p>在设备上识别前 45 秒。请按原曲填写速度；调号、拍号需对照原曲校对。</p>
          </div>
            <span id="scoreAttachHost" style={{display:"contents"}}></span>
            <span data-audio-control="scoreXmlAttachment" style={{display:"contents"}} />
          </header>
          <div id="scoreRecognition" className="score-recognition" hidden={!visual}>
            <div className="score-tools">
              <label>谱型 <ScoreSelect field="scoreRecognitionType"><option value="auto">自动判断</option><option value="staff">五线谱</option><option value="numbered">简谱</option></ScoreSelect></label>
              <span id="scoreRecognizeHost" style={{display:"contents"}}></span>
            </div>
            <p>识别会将当前图片或 PDF 页发送给视觉服务。结果请对照原谱校对。</p>
            <ul id="scoreRecognitionNotes" hidden></ul>
          </div>
          <ScoreEmpty />
          <div id="scoreNotationTools" className="score-tools score-notation-tools" role="group" aria-label="数字乐谱工具" hidden={!notationTools}>
            <span id="scoreNotationTransportHost" style={{display:"contents"}}></span>
            <label id="scorePreviewTempoField" hidden={!showManualTempo}>起始速度 <span data-audio-control="scorePreviewTempo" style={{display:"contents"}} /> BPM</label>
            <span data-audio-control="scoreNotationUndo" style={{display:"contents"}} />
            <span data-audio-control="scoreNotationRedo" style={{display:"contents"}} />
            <span id="scoreDigitalTools" style={{display:"contents"}}></span>
            <ScoreNotice notation />
          </div>
          <div id="scoreNotation" className="score-notation" style={{...typography,"--score-view-width":notationWidth?notationWidth+"px":undefined,"--score-view-zoom":notationZoom} as React.CSSProperties} role="region" tabIndex={0} aria-label={renderedFormat==="numbered"?"数字简谱":"数字五线谱"} hidden={!renderedFormat}></div>
          <details id="scoreEdit" className="score-meta" hidden={!canCorrectPitch}>
            <summary>纠正音高</summary>
            <div className="score-edit" id="scorePitchCorrection"></div>
          </details>
          <ScoreFileDetails />
        </section>
      </div>
      <section id="scoreKeyboardPanel" className="score-panel score-keyboard-panel" aria-labelledby="scoreKeyboardTitle" hidden={!writing}>
        <header className="score-panel-header">
          <h2 id="scoreKeyboardTitle">钢琴键盘</h2>
          <div className="score-tools">
            <label><ScoreInput field="scoreWritingInput" type="checkbox" /> 录入音符</label>
            <span data-audio-control="scoreKeyboardLower" style={{display:"contents"}} />
            <span data-audio-control="scoreKeyboardRaise" style={{display:"contents"}} />
            <output id="scoreKeyboardRange">{keyboardRange}</output>
          </div>
        </header>
        <p className="score-keyboard-help">电脑键盘 A S D F G H J K 弹白键，W E T Y U 弹黑键。也可以按住鼠标或手指扫过琴键。</p>
        <div id="scoreDegreeKeys" className="score-tools score-degree-keys" hidden={!numbered}></div>
        <div className="score-keyboard-scroll"><div id="scoreKeyboard" className="score-keyboard"></div></div>
      </section>
    </>
  );
}
