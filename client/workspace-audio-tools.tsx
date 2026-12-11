import { useEffect,useRef } from "react";
import { createStore,useStore } from "zustand";
import { SelectOptions } from "./workspace-options";
import type { OptionGroup } from "./workspace-options";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

type StemActions = {
  pick(): void;
  select(file: File): void;
  fromStudio(): void;
  start(): void;
  cancel(): void;
  apply(): void;
};

type StemView = {
  name?: string;
  message: string;
  busy: boolean;
  hasStudio: boolean;
  hasSource: boolean;
  hasResult: boolean;
  separating: boolean;
};

export function mountStemPanel(panel: HTMLElement, actions: StemActions) {
  const root = createRoot(panel);
  return (view: StemView) => {
    flushSync(() => root.render(<>

                <summary><span>原声分离</span><small>4 条音轨</small></summary>
                <div className="transcription-body">
                  <p className="transcription-description">在设备上提取人声、鼓、贝斯和伴奏。首次使用需要下载模型。</p>
                  <button id="stemChoose" onClick={actions.pick} disabled={view.busy} type="button" className="transcription-picker">
                    <span className="transcription-file-copy">
                      <strong id="stemFileName">{view.name || "选择歌曲"}</strong>
                      <small>音频、MP4 或 MOV · 最长 45 秒</small>
                    </span>
                    <span className="transcription-picker-action" aria-hidden="true">浏览</span>
                  </button>
                  <input id="stemFile" onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) actions.select(file); }} type="file" accept="audio/*,video/mp4,video/quicktime,.m4a,.mp3,.wav,.mp4,.mov" hidden />
                  <output className="transcription-feedback" id="stemStatus" role="status" hidden={!view.message}>{view.message}</output>
                  <div className="transcription-actions">
                    <button id="stemFromStudio" onClick={actions.fromStudio} type="button" hidden={!view.hasStudio} disabled={view.busy}>使用创作台原声</button>
                    <button className="transcription-primary" id="stemStart" onClick={actions.start} type="button" disabled={!view.hasSource || view.busy}>开始分离</button>
                    <button id="stemCancel" onClick={actions.cancel} type="button" hidden={!view.separating}>取消</button>
                    <button className="transcription-primary" id="stemApply" onClick={actions.apply} type="button" hidden={!view.hasResult} disabled={view.busy}>追加 4 条原声音轨</button>
                  </div>
                </div>
              
    </>));
  };
}

const transcription=createStore(()=>({
  name:"选择音频",mode:"quick", description:"", message:"",busy:false,canStart:false,cancellable:false,
  hasResult:false,canPreview:false,previewing:false,applied:false,hasMidi:false,canUndo:false,
}));
export const setTranscriptionView=transcription.setState;

type TranscriptionActions = {
  choose(): void;
  select(): void;
  describe(mode:string): void;
  submit(): void;
  cancel(): void;
  chooseMidi(): void;
  importMidi(file: File): void;
  preview(): void;
  apply(): void;
  undo(): void;
  download(): void;
};

export function mountTranscriptionPanel(panel: HTMLElement, actions: TranscriptionActions) {
  const root=createRoot(panel);
  flushSync(()=>root.render(<TranscriptionPanel actions={actions} />));
}

function TranscriptionPanel({actions}:{actions:TranscriptionActions}) {
  const view=useStore(transcription);
  const body=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const node=body.current;
    if(!node||typeof IntersectionObserver!=="function")return;
    const observer=new IntersectionObserver(([entry])=>{
      document.body.classList.toggle("transcription-in-view",entry.isIntersecting);
    });
    observer.observe(node);
    return ()=>{observer.disconnect();document.body.classList.remove("transcription-in-view");};
  },[]);
  return <>

                <summary><span>音频转 MIDI</span><small>可编辑音符</small></summary>
                <div className="transcription-body" ref={body}>
                  <p className="transcription-description" id="transcriptionServiceStatus" role="status">{view.description}</p>

                  <form className="transcription-form" id="transcriptionForm" onSubmit={event => { event.preventDefault(); actions.submit(); }}>
                    <label className="transcription-mode">识别方式
                      <select id="transcriptionMode" disabled={view.busy} value={view.mode} onChange={event=>actions.describe(event.currentTarget.value)}>
                        <option value="quick">快速识别 · 单旋律</option>
                        <option value="poly">快速识别 · 和弦与复音</option>
                        <option value="stems">分轨识别 · 人声、贝斯、伴奏</option>
                      </select>
                    </label>
                    <button id="transcriptionChoose" disabled={view.busy} onClick={actions.choose} type="button" className="transcription-picker">
                      <span className="transcription-file-copy">
                        <strong id="transcriptionFileName">{view.name}</strong>
                        <small id="transcriptionFormatHint">音频、MP4 或 MOV · 前 45 秒</small>
                      </span>
                      <span className="transcription-picker-action" aria-hidden="true">浏览</span>
                    </button>
                    <input id="transcriptionFile" onChange={actions.select} type="file" accept="audio/*,video/mp4,video/quicktime,.wav,.mp3,.flac,.ogg,.m4a,.mp4,.mov" hidden />
                    <div className="transcription-actions">
                      <button id="transcriptionStart" className="transcription-primary" type="submit" disabled={!view.canStart}>识别音符</button>
                      <button id="transcriptionCancel" onClick={actions.cancel} type="button" hidden={!view.cancellable}>取消</button>
                      <button id="transcriptionImport" disabled={view.busy} onClick={actions.chooseMidi} type="button">导入 MIDI</button>
                      <input id="transcriptionMidiFile" onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) actions.importMidi(file); }} type="file" accept=".mid,.midi,audio/midi,audio/x-midi" hidden />
                    </div>
                  </form>

                  <output className="transcription-feedback" id="transcriptionStatus" role="status" hidden={!view.message}>{view.message}</output>
                  <section className="transcription-results" id="transcriptionResults" aria-label="转写结果" hidden={!view.hasResult}>
                    <canvas id="transcriptionRoll" width="900" height="150" role="img" aria-label="待加入编曲的 MIDI 音符预览"></canvas>
                    <ul id="transcriptionSummary"></ul>
                    <div className="transcription-actions">
                      <button id="transcriptionPreview" onClick={actions.preview} type="button" disabled={!view.canPreview}>{view.previewing?"停止试听":"试听 MIDI"}</button>
                      <button id="transcriptionApply" onClick={actions.apply} className="transcription-primary" type="button" hidden={view.applied} disabled={!view.hasResult||view.applied}>加入编曲</button>
                      <button id="transcriptionDownload" onClick={actions.download} type="button" hidden={!view.hasMidi}>下载 MIDI</button>
                    </div>
                  </section>
                  <button className="transcription-undo" id="transcriptionUndo" onClick={actions.undo} type="button" hidden={!view.canUndo}>撤销本次导入</button>

                </div>
              
  </>;
}

const groupRoots = new WeakMap<HTMLElement, ReturnType<typeof createRoot>>();
export function renderTranscriptionGroups(
  host: HTMLElement, groups:{name:string; count:number; trackId?:string; instrument?:string}[],
  options: OptionGroup[], choose: (trackId:string,select:HTMLSelectElement) => void,
) {
  const root=groupRoots.get(host) ?? createRoot(host);
  groupRoots.set(host,root);
  flushSync(()=>root.render(groups.map(({name,count,trackId,instrument},index)=>(
    <li key={trackId ?? index}><strong>{name}</strong><span>{count} 个音符</span>
      {trackId && <label>音色<select aria-label={name+"音色"}
        ref={select=>{if(select && instrument)select.value=instrument;}}
        onChange={event=>choose(trackId,event.currentTarget)}><SelectOptions groups={options} /></select></label>}
    </li>
  ))));
}
