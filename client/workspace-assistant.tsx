import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { ClipboardEvent, KeyboardEvent } from "react";

type AssistantActions = {
  toggle(): void;
  open(): void;
  close(): void;
  escape(): void;
  task(value: string): void;
  applySingleTrack(action: string): void;
  scope(value: string): void;
  example(value: string): void;
  submit(): void;
  refresh(): void;
  pickImage(): void;
  addImages(files: File[]): void;
  apply(): void;
  preview(): void;
  undo(): void;
  reconnect(): void;
  openReader(): void;
  readerClosed(): void;
  updateReadingJump(): void;
  latest(): void;
  readingApply(): void;
};

type AssistantView = {
  status:string; busy:boolean; composing:boolean; task:string; scope:string;
  showApply:boolean; applyDisabled:boolean; applyLabel:string; hasPlan:boolean; sendLabel:string;
  canUndo:boolean; canPreview:boolean; scopeLabel:string; effectLabel:string;
};
const initialView:AssistantView = {
  status:"本地示例模式 · 尚未接入模型",busy:false,composing:false,task:"chat",scope:"song",
  showApply:false,applyDisabled:true,applyLabel:"应用到编曲",hasPlan:false,sendLabel:"提交",
  canUndo:false,canPreview:false,scopeLabel:"当前轨：—",effectLabel:"可单独调整军鼓混响",
};

function Sidebar({actions,view}: {actions: AssistantActions; view:AssistantView}) {
  function paste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(event.clipboardData.items)
      .filter(item => item.type.startsWith("image/"))
      .map(item => item.getAsFile())
      .filter((file): file is File => file !== null);
    if (!files.length) return;
    event.preventDefault();
    const textarea = event.currentTarget;
    const text = event.clipboardData.getData("text/plain");
    if (text) textarea.setRangeText(text, textarea.selectionStart, textarea.selectionEnd, "end");
    actions.addImages(files);
  }
  function onEscape(event: KeyboardEvent) {
    if (event.key === "Escape") actions.escape();
  }
  return <>
<header className="assistant-sidebar-header" onKeyDown={onEscape}><button className="assistant-launcher" type="button" id="assistantSidebarToggle" onClick={actions.toggle} aria-expanded="false" aria-controls="arrangementAIPanel" aria-label="打开 AI 编曲助手" title="AI 编曲助手"><img src="brand/melohum-mark.svg" alt="" /><span className="assistant-launcher-label">AI 编曲助手</span><small id="assistantCurrentPage" hidden></small></button><span id="assistantQuestionBadge" hidden>通用问答</span><button className="assistant-close" type="button" id="assistantSidebarClose" onClick={actions.close} aria-label="收起 AI 编曲助手" title="收起">×</button></header>
    <section className="arrangement-ai-panel" id="arrangementAIPanel" onKeyDown={onEscape} aria-label="AI 编曲实验助手">
                <div className="assistant-intro">
                  <h2>AI 编曲助手</h2>
                  <div className="assistant-task-tabs" role="group" aria-label="助手用途" data-assistant-compose-only="">
                    <button type="button" data-assistant-task="chat" disabled={view.busy} onClick={event => actions.task(event.currentTarget.dataset.assistantTask!)} aria-pressed={view.task==="chat"}>通用问答</button>
                    <button type="button" data-assistant-task="compose" disabled={view.busy} onClick={event => actions.task(event.currentTarget.dataset.assistantTask!)} aria-pressed={view.task==="compose"}>AI 成曲</button>
                  </div>
                  <div className="assistant-task-tabs assistant-compose-options" id="assistantComposeScope" role="group" aria-label="AI 成曲选项" hidden={!view.composing}>
                    <button type="button" data-compose-scope="track" disabled={view.busy} onClick={event => actions.scope(event.currentTarget.dataset.composeScope!)} aria-pressed={view.scope==="track"}>局部调整</button>
                    <button type="button" data-compose-scope="song" disabled={view.busy} onClick={event => actions.scope(event.currentTarget.dataset.composeScope!)} aria-pressed={view.scope==="song"}>重新生成全曲</button>
                  </div>
                  <output className="assistant-status" id="assistantStatus" aria-live="polite">{view.status}</output>
                  <select id="assistantMode" onChange={actions.refresh} hidden aria-label="助手服务状态"><option value="demo">本机示例</option><option value="online" disabled>在线服务</option></select>
                  <details className="assistant-options" data-assistant-compose-only=""><summary>助手设置与快捷示例</summary>
                  <label className="inline-check"><input type="checkbox" id="assistantPreferRecorded" defaultChecked /> 优先使用真实采样</label>
                  <p className="assistant-mode-note">AI 成曲会生成主旋律、和声、贝斯与鼓组音符，并分配段落。需登录且模型服务可用；示例模式仅演示预设操作。应用完整分轨将替换当前编曲，可撤销恢复。</p>
                  <button className="assistant-link" id="assistantReconnect" onClick={actions.reconnect} type="button">检测模型服务 ↗</button>
                  <div id="assistantExamples" className="assistant-examples" aria-label="示例想法">
                    <button type="button" data-assistant-example="我要动次打次，军鼓混响强一点" onClick={event => actions.example(event.currentTarget.dataset.assistantExample!)}>动次打次 + 强混响军鼓 ↗</button>
                    <button type="button" data-assistant-example="让当前音轨更明亮，音量小一点" onClick={event => actions.example(event.currentTarget.dataset.assistantExample!)}>当前音色更亮、音量更小 ↗</button>
                    <button type="button" data-assistant-example="新增一条切分 Funk 吉他实验轨" onClick={event => actions.example(event.currentTarget.dataset.assistantExample!)}>新增切分 Funk 吉他 ↗</button>
                  </div>
                  <div className="assistant-range-controls">
                    <label>实验目标<select id="assistantScope" aria-label="实验目标"><option value="new">优先新建实验轨</option><option value="selected">优先调整当前轨</option></select></label>
                    <label>从第几小节<input id="assistantStartBar" type="number" defaultValue="1" min="1" max="256" step="1" aria-label="实验开始小节" /></label>
                    <label>实验小节数<input id="assistantBars" type="number" defaultValue="4" min="1" max="16" step="1" aria-label="实验小节数" /></label>
                  </div>
                  </details>
                  <output className="assistant-selected-track" id="assistantSelectedTrack" hidden={!view.composing}>{view.scopeLabel}</output>
                </div>
                <div id="assistantPageQuestions" className="assistant-examples" aria-label="当前页面的建议问题" hidden></div><div className="assistant-conversation">
                  <div className="assistant-messages" id="assistantMessages" role="log" aria-label="编曲对话" aria-live="polite"></div>
                  <div className="assistant-reading-tools">
                    <button id="assistantExpandReading" onClick={actions.openReader} type="button" aria-haspopup="dialog" aria-controls="assistantReadingDialog">展开阅读</button>
                  </div>
                  <section className="assistant-plan" id="assistantPlan" aria-label="待试听方案" hidden={!view.hasPlan}><strong id="assistantPlanLabel">示例实验方案</strong><ul id="assistantChanges"></ul></section>
                  <section id="assistantSingleTrack" className="assistant-plan" aria-label="单轨草稿" hidden>
                    <label id="assistantTrackInstrumentLabel" hidden>选择单轨乐器<select id="assistantTrackInstrument"></select></label>
                    <output id="assistantTrackStatus" role="status"></output>
                    <div id="assistantTrackChoices" hidden>
                      <button type="button" data-single-track="save" onClick={() => actions.applySingleTrack("save")}>保存到素材库</button>
                      <button type="button" data-single-track="append" onClick={() => actions.applySingleTrack("append")}>追加为新轨</button>
                      <button type="button" data-single-track="replace" onClick={() => actions.applySingleTrack("replace")}>替换全部音轨</button>
                    </div>
                  </section>
                  <form id="assistantForm" onSubmit={event => { event.preventDefault(); actions.submit(); }} className="assistant-form"><label htmlFor="assistantPrompt">你的音乐想法</label><div className="assistant-image-tools"><button type="button" id="assistantImagePick" onClick={actions.pickImage}>＋ 添加参考图</button><input id="assistantImageInput" onChange={event => { const files = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ""; actions.addImages(files); }} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden /><span>也可直接粘贴图片</span></div><div className="assistant-image-preview" id="assistantImagePreview" hidden></div><textarea id="assistantPrompt" onChange={actions.refresh} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); actions.submit(); } }} onPaste={paste} maxLength={4000} rows={3} placeholder="例如：生成 32 小节 Dubstep，140 BPM；前奏、主题、Drop、结尾，鼓、低音、和声与主旋律分工明确。可粘贴曲谱、参考图或编曲截图。"></textarea><div><small>Enter 提交 · Shift + Enter 换行</small><button type="submit" id="assistantSend" hidden={view.showApply} disabled={view.busy}>{view.sendLabel}</button></div><button type="button" className="solid-action" id="assistantApply" onClick={actions.apply} hidden={!view.showApply} disabled={view.applyDisabled}>{view.applyLabel}</button></form>
                  <div className="assistant-experiment-actions" data-assistant-compose-only=""><button id="assistantPreview" onClick={actions.preview} type="button" disabled={!view.canPreview}>▶ 单独试听本次实验</button><button id="assistantUndo" onClick={actions.undo} type="button" disabled={!view.canUndo}>↶ 撤销本次实验</button></div>
                  <output className="assistant-effect-readout" id="assistantEffectReadout" data-assistant-compose-only="">{view.effectLabel}</output>
                </div>
              </section>
  </>;
}

export function mountAssistant(sidebar: HTMLElement, toolbar: HTMLElement, reading: HTMLElement, actions: AssistantActions) {
  const sidebarRoot = createRoot(sidebar);
  const toolbarRoot = createRoot(toolbar);
  const readingRoot = createRoot(reading);
  function render(view:AssistantView) {
    flushSync(()=>sidebarRoot.render(<Sidebar actions={actions} view={view} />));
  }
  render(initialView);
  flushSync(() => {
    toolbarRoot.render(<button className="outline-action" id="arrangeOpenAssistant" onClick={actions.open} type="button" aria-controls="assistantSidebar" aria-expanded="false">AI 助手</button>);
    readingRoot.render(<dialog id="assistantReadingDialog" onClose={actions.readerClosed} aria-labelledby="assistantReadingTitle">
      <header>
        <h2 id="assistantReadingTitle">AI 助手对话</h2>
        <form method="dialog"><button type="submit" autoFocus>收起</button></form>
      </header>
      <div className="assistant-reading-messages" id="assistantReadingMessages" onScroll={actions.updateReadingJump} role="log" aria-label="AI 助手对话内容" tabIndex={0}></div>
      <footer className="assistant-reading-footer">
        <button type="button" id="assistantReadingLatest" onClick={actions.latest}>跳到最新</button>
        <button type="button" className="solid-action" id="assistantReadingApply" onClick={actions.readingApply} hidden>应用到编曲</button>
      </footer>
    </dialog>);
  });
  return render;
}
