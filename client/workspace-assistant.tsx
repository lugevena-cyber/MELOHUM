import { WorkspaceButton } from "./workspace-command";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { useLayoutEffect,useRef,useState } from "react";
import { createStore,useStore } from "zustand";
import { AssistantMessageList } from "./workspace-controls";
import type { Message } from "./workspace-controls";
import { useWorkspacePage } from "./workspace-location";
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
  changePrompt(value: string): void;
  pickImage(): void;
  addImages(files: File[]): void;
  apply(): void;
  preview(): void;
  undo(): void;
  reconnect(): void;
  readingApply(): boolean;
};

type AssistantView = {
  status:string; busy:boolean; composing:boolean; task:string; scope:string;
  showApply:boolean; applyDisabled:boolean; applyLabel:string; hasPlan:boolean; sendLabel:string;
  canUndo:boolean; canPreview:boolean; scopeLabel:string; effectLabel:string;
  planLabel:string; changes:string[]; imageCount:number;
  prompt:string; placeholder:string;
  title:string; page:string; floating:boolean; expanded:boolean;
};
const initialView:AssistantView = {
  status:"本地示例模式 · 尚未接入模型",busy:false,composing:false,task:"chat",scope:"song",
  showApply:false,applyDisabled:true,applyLabel:"应用到编曲",hasPlan:false,sendLabel:"提交",
  canUndo:false,canPreview:false,scopeLabel:"当前轨：—",effectLabel:"可单独调整军鼓混响",
  planLabel:"示例实验方案",changes:[],imageCount:0,
  prompt:"",placeholder:"",title:"AI 编曲助手",page:"",floating:false,expanded:false,
};

const settings=createStore(()=>({target:"new",startBar:"1",bars:"4",preferRecorded:true,instrument:"",groups:[] as {label?:string;options:{value:string;label:string}[]}[]}));
export const getAssistantSettings=settings.getState;
export const setAssistantSettings=settings.setState;
const messages=createStore(()=>[] as readonly Message[]);
export const setAssistantMessages=(next:readonly Message[])=>messages.setState(next,true);

const singleTrack=createStore(()=>({visible:false,picking:false,current:false,appended:false,busy:false,saved:false,status:""}));
export const setSingleTrackView=singleTrack.setState;

function SingleTrackDraft({apply}:{apply:AssistantActions["applySingleTrack"]}) {
  const view=useStore(singleTrack);
  const instrument=useRef<HTMLSelectElement>(null);
  const {instrument:selected,groups}=useStore(settings);
  useLayoutEffect(()=>{if(view.visible&&view.picking)instrument.current?.focus();},[view.visible,view.picking]);
  return <section id="assistantSingleTrack" className="assistant-plan" aria-label="单轨草稿" hidden={!view.visible}>
    <label id="assistantTrackInstrumentLabel" hidden={!view.picking}>选择单轨乐器<select id="assistantTrackInstrument" ref={instrument} value={selected} onChange={event=>setAssistantSettings({instrument:event.currentTarget.value})}>
      <option value="">请选择乐器</option>{groups.map(({label,options},i)=>label?<optgroup key={label} label={label}>
        {options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
      </optgroup>:options.map(option=><option key={i+option.value} value={option.value}>{option.label}</option>))}
    </select></label>
    <output id="assistantTrackStatus" role="status">{view.status}</output>
    <div id="assistantTrackChoices" hidden={!view.current}>
      <button type="button" data-single-track="save" disabled={view.busy||view.saved} onClick={()=>apply("save")}>保存到素材库</button>
      <button type="button" data-single-track="append" disabled={view.busy} onClick={()=>apply("append")}>{view.appended?"撤销新轨":"追加为新轨"}</button>
      <button type="button" data-single-track="replace" disabled={view.busy} hidden={view.appended} onClick={()=>apply("replace")}>替换全部音轨</button>
    </div>
  </section>;
}

function Sidebar({actions,view,openReader}: {actions: AssistantActions; view:AssistantView;openReader:(from:HTMLElement)=>void}) {
  const {target,startBar,bars,preferRecorded}=useStore(settings);
  const log=useRef<HTMLDivElement>(null),entries=useStore(messages);
  useLayoutEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[entries]);
  function paste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(event.clipboardData.items)
      .filter(item => item.type.startsWith("image/"))
      .map(item => item.getAsFile())
      .filter((file): file is File => file !== null);
    if (!files.length) return;
    event.preventDefault();
    const textarea = event.currentTarget;
    const text = event.clipboardData.getData("text/plain");
    if (text) {
      const start=textarea.selectionStart;
      const value=(view.prompt.slice(0,start)+text+view.prompt.slice(textarea.selectionEnd)).slice(0,4000);
      actions.changePrompt(value);
      textarea.setSelectionRange(start+text.length,start+text.length);
    }
    actions.addImages(files);
  }
  function onEscape(event: KeyboardEvent) {
    if (event.key === "Escape") actions.escape();
  }
  return <>
<header className="assistant-sidebar-header" onKeyDown={onEscape}><button className="assistant-launcher" type="button" id="assistantSidebarToggle" onClick={actions.toggle} aria-expanded={view.expanded} aria-controls="arrangementAIPanel" aria-label={(view.expanded?"收起 ":"打开 ")+view.title} title={view.title}><img src="brand/uh-hum-mark.svg" alt="" /><span className="assistant-launcher-label">{view.title}</span><small id="assistantCurrentPage" hidden={!view.floating}>{view.page ? "当前页面："+view.page : ""}</small></button><span id="assistantQuestionBadge" hidden={!view.floating}>通用问答</span><button className="assistant-close" type="button" id="assistantSidebarClose" onClick={actions.close} aria-label="收起 AI 编曲助手" title="收起">×</button></header>
    <section className="arrangement-ai-panel" id="arrangementAIPanel" onKeyDown={onEscape} aria-label={view.title}>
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
                  <details className="assistant-options" data-assistant-compose-only=""><summary>助手设置与快捷示例</summary>
                  <label className="inline-check"><input type="checkbox" id="assistantPreferRecorded" checked={preferRecorded} onChange={event=>setAssistantSettings({preferRecorded:event.currentTarget.checked})} /> 优先使用真实采样</label>
                  <p className="assistant-mode-note">AI 成曲会生成主旋律、和声、贝斯与鼓组音符，并分配段落。需登录且模型服务可用；示例模式仅演示预设操作。应用完整分轨将替换当前编曲，可撤销恢复。</p>
                  <button className="assistant-link" id="assistantReconnect" onClick={actions.reconnect} type="button">检测模型服务 ↗</button>
                  <div id="assistantExamples" className="assistant-examples" aria-label="示例想法">
                    <button type="button" data-assistant-example="我要动次打次，军鼓混响强一点" onClick={event => actions.example(event.currentTarget.dataset.assistantExample!)}>动次打次 + 强混响军鼓 ↗</button>
                    <button type="button" data-assistant-example="让当前音轨更明亮，音量小一点" onClick={event => actions.example(event.currentTarget.dataset.assistantExample!)}>当前音色更亮、音量更小 ↗</button>
                    <button type="button" data-assistant-example="新增一条切分 Funk 吉他实验轨" onClick={event => actions.example(event.currentTarget.dataset.assistantExample!)}>新增切分 Funk 吉他 ↗</button>
                  </div>
                  <div className="assistant-range-controls">
                    <label>实验目标<select id="assistantScope" aria-label="实验目标" value={target} onChange={event=>setAssistantSettings({target:event.currentTarget.value})}><option value="new">优先新建实验轨</option><option value="selected">优先调整当前轨</option></select></label>
                    <label>从第几小节<input id="assistantStartBar" type="number" value={startBar} onChange={event=>setAssistantSettings({startBar:event.currentTarget.value})} min="1" max="256" step="1" aria-label="实验开始小节" /></label>
                    <label>实验小节数<input id="assistantBars" type="number" value={bars} onChange={event=>setAssistantSettings({bars:event.currentTarget.value})} min="1" max="16" step="1" aria-label="实验小节数" /></label>
                  </div>
                  </details>
                  <output className="assistant-selected-track" id="assistantSelectedTrack" hidden={!view.composing}>{view.scopeLabel}</output>
                </div>
                <div id="assistantPageQuestions" className="assistant-examples" aria-label="当前页面的建议问题" hidden={!view.floating}></div><div className="assistant-conversation">
                  <div className="assistant-messages" id="assistantMessages" ref={log} role="log" aria-label="编曲对话" aria-live="polite"><AssistantMessageList messages={entries} /></div>
                  <div className="assistant-reading-tools">
                    <button id="assistantExpandReading" onClick={event=>openReader(event.currentTarget)} type="button" aria-haspopup="dialog" aria-controls="assistantReadingDialog">展开阅读</button>
                  </div>
                  <section className="assistant-plan" id="assistantPlan" aria-label="待试听方案" hidden={!view.hasPlan}><strong id="assistantPlanLabel">{view.planLabel}</strong><ul id="assistantChanges">
                    {view.changes.map((change,index)=><li key={index}>{change}</li>)}
                  </ul></section>
                  <SingleTrackDraft apply={actions.applySingleTrack} />
                  <form id="assistantForm" onSubmit={event => { event.preventDefault(); actions.submit(); }} className="assistant-form"><label htmlFor="assistantPrompt">你的音乐想法</label><div className="assistant-image-tools"><button type="button" id="assistantImagePick" onClick={actions.pickImage}>{view.imageCount ? `＋ 添加参考图（${view.imageCount}/3）` : "＋ 添加参考图"}</button><input id="assistantImageInput" onChange={event => { const files = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ""; actions.addImages(files); }} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden /><span>也可直接粘贴图片</span></div><div className="assistant-image-preview" id="assistantImagePreview" hidden={!view.imageCount}></div><textarea id="assistantPrompt" value={view.prompt} onChange={event=>actions.changePrompt(event.currentTarget.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); actions.submit(); } }} onPaste={paste} maxLength={4000} rows={3} placeholder={view.placeholder}></textarea><div><small>Enter 提交 · Shift + Enter 换行</small><button type="submit" id="assistantSend" hidden={view.showApply} disabled={view.busy}>{view.sendLabel}</button></div><button type="button" className="solid-action" id="assistantApply" onClick={actions.apply} hidden={!view.showApply} disabled={view.applyDisabled}>{view.applyLabel}</button></form>
                  <div className="assistant-experiment-actions" data-assistant-compose-only=""><button id="assistantPreview" onClick={actions.preview} type="button" disabled={!view.canPreview}>▶ 单独试听本次实验</button><button id="assistantUndo" onClick={actions.undo} type="button" disabled={!view.canUndo}>↶ 撤销本次实验</button></div>
                  <output className="assistant-effect-readout" id="assistantEffectReadout" data-assistant-compose-only="">{view.effectLabel}</output>
                </div>
              </section>
  </>;
}

export function mountAssistant(sidebar: HTMLElement, toolbar: HTMLElement, reading: HTMLElement, actions: AssistantActions) {
  const sidebarRoot = createRoot(sidebar);
  const dock = sidebar.parentElement!;
  const toolbarRoot = createRoot(toolbar);
  const readingRoot = createRoot(reading);
  const opener=createStore<HTMLElement|null>(()=>null);
  const openReader=(element:HTMLElement)=>opener.setState(element,true);
  function Placement({view}: {view:AssistantView}) {
    useLayoutEffect(() => {
      const destination=view.floating?document.body:dock;
      if (sidebar.parentElement!==destination) destination.append(sidebar);
    },[view.floating]);
    return <aside id="assistantSidebar" aria-label={view.title} data-chat-only={view.floating?"":undefined}
      className={`assistant-sidebar ${view.floating?"assistant-floating":"assistant-docked"}${view.expanded?"":" collapsed"}`}>
      <Sidebar actions={actions} view={view} openReader={openReader} />
    </aside>;
  }
  function Reading({view}:{view:AssistantView}) {
    const from=useStore(opener), entries=useStore(messages), page=useWorkspacePage();
    const dialog=useRef<HTMLDialogElement>(null), log=useRef<HTMLDivElement>(null);
    const originalPage=useRef(page), follow=useRef(true);
    const [atLatest,setAtLatest]=useState(true);
    function measure(){
      const panel=log.current;
      follow.current=!panel||panel.scrollHeight-panel.clientHeight-panel.scrollTop<24;
      setAtLatest(follow.current);
    }
    useLayoutEffect(()=>{
      const element=dialog.current;
      if(!element)return;
      if(from&&!element.open){originalPage.current=page;element.showModal();follow.current=true;}
      else if(element.open&&(!from||originalPage.current!==page))element.close();
    },[from,page]);
    useLayoutEffect(()=>{if(from&&follow.current&&log.current){log.current.scrollTop=log.current.scrollHeight;measure();}},[entries,from]);
    return <dialog id="assistantReadingDialog" ref={dialog} aria-labelledby="assistantReadingTitle"
      onClose={()=>{if(dialog.current?.open)return;opener.setState(null,true);if(originalPage.current===page)from?.focus({preventScroll:true});}}
      onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close();}}>
      <header><h2 id="assistantReadingTitle">AI 助手对话</h2><form method="dialog"><button type="submit" autoFocus>收起</button></form></header>
      <div ref={log} className="assistant-reading-messages" id="assistantReadingMessages" onScroll={measure} role="log" aria-label="AI 助手对话内容" tabIndex={0}>
        <AssistantMessageList messages={entries} />
      </div>
      <footer className="assistant-reading-footer">
        <button type="button" id="assistantReadingLatest" disabled={atLatest} onClick={()=>log.current?.scrollTo({top:log.current.scrollHeight,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})}>跳到最新</button>
        <button type="button" className="solid-action" id="assistantReadingApply" hidden={!view.hasPlan} disabled={view.applyDisabled}
          onClick={()=>{if(actions.readingApply())dialog.current?.close();}}>{view.applyLabel}</button>
      </footer>
    </dialog>;
  }

  function render(view:AssistantView) {
    flushSync(() => {
      sidebarRoot.render(<Placement view={view} />);
      toolbarRoot.render(<WorkspaceButton className="outline-action" id="arrangeOpenAssistant" onClick={actions.open}
        type="button" aria-controls="assistantSidebar" aria-expanded={!view.floating && view.expanded}>AI 助手</WorkspaceButton>);
      readingRoot.render(<Reading view={view} />);
    });
  }
  render(initialView);
  return render;
}
