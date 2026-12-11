import { WorkspaceButton } from "./workspace-command";
import type { MouseEventHandler } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { createStore, useStore } from "zustand";

type CloudView = {
  status: string;
  statusLabel: string;
  accountLabel: string;
  accountAction: string;
  connected: boolean;
  libraryTitle: string;
  libraryDetail: string;
};

const cloud = createStore<CloudView>(() => ({
  status: "signed-out",
  statusLabel: "未连接云端",
  accountLabel: "登录",
  accountAction: "登录云端",
  connected: false,
  libraryTitle: "未连接云端",
  libraryDetail: "登录后可跨设备同步作品",
}));

const playback = createStore(() => ({sourcePlaying: false, labNote: ""}));
const transport = createStore(() => ({
  playing: false, time: "00:00.0", status: "等待播放",
  metronome: false, beat: "" as "" | "beat" | "accent",
}));
const arrangementSummary = createStore(() => ({tracks: 0, notes: 0, audio: 0, length: "00:12"}));

const disclaimer=createStore(()=>({text:"使用 ChatGPT 登录；你的账户数据云端保存。"}));
export function setAuthStorageNote(text:string) { disclaimer.setState({text}); }
function AuthStorageNote() {
  return <p className="auth-footnote">{useStore(disclaimer,state=>state.text)}</p>;
}

const toast=createStore(()=>({message:"",visible:false}));
export const setToast=toast.setState;

function Toast() {
  const {message,visible}=useStore(toast);
  return <div className={visible?"toast visible":"toast"} id="toast" role="status" aria-live="polite">{message}</div>;
}

export function ArrangementEmpty({add}:{add?:MouseEventHandler<HTMLButtonElement>}) {
  const tracks=useStore(arrangementSummary,state=>state.tracks);
  return <div className="arrangement-empty" id="arrangementEmpty" hidden={tracks>0}>
    <strong>还没有音轨</strong>
    <p>添加空白音轨，用下方键盘逐轨录制，也可填入创作台旋律。</p>
    <button id="arrangementEmptyAddBtn" className="solid-action" type="button" onClick={add}>添加第一条音轨</button>
  </div>;
}

export const updateTransport = transport.setState;
export const updateArrangementSummary = arrangementSummary.setState;

export function ArrangementPlayButton({id, toggle}: {id: string; toggle?: () => void}) {
  const playing = useStore(transport, state => state.playing);
  const label = playing ? "暂停编曲" : "播放编曲";
  return <WorkspaceButton className={playing ? "play-button is-playing" : "play-button"} id={id}
    type="button" aria-label={label} title={label} onClick={toggle}>
    <svg className="play-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.3 19 12 8.5 18.7V5.3Z" /></svg>
    <svg className="pause-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zm5 0h3v14h-3z" /></svg>
  </WorkspaceButton>;
}

export function MetronomeButton({id, toggle}: {id: string; toggle?: () => void}) {
  const enabled = useStore(transport, state => state.metronome);
  const beat = useStore(transport, state => state.beat);
  const pulse = beat === "accent" ? " beat-pulse accent-beat" : beat === "beat" ? " beat-pulse" : "";
  return <WorkspaceButton className={`ghost-button${pulse}`} id={id} type="button" aria-pressed={enabled} onClick={toggle}>
    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 3h6l3 14H4L7 3Zm0 8h6M10 3l-2 8" /></svg>
    节拍器
  </WorkspaceButton>;
}

function ArrangementReadout() {
  const time = useStore(transport, state => state.time);
  const status = useStore(transport, state => state.status);
  return <><strong id="arrangeTime">{time}</strong><span id="arrangeStatus">{status}</span></>;
}

function ArrangementSummary() {
  const {tracks, notes, audio, length} = useStore(arrangementSummary);
  return <>
    <span><b id="arrangementTrackCount">{tracks}</b> 音轨</span>
    <span><b id="arrangementNoteCount">{notes}</b> 音符</span>
    <span id="arrangementAudioSummary" hidden={!audio}><b id="arrangementAudioCount">{audio}</b> 原声</span>
    <span><b id="arrangementLength">{length}</b> 长度</span>
  </>;
}
const works = createStore(() => ({
  total: 0, notes: 0, latest: "—", hasResults: false, filteredOut: false,
  previewId: null as string | null, previewLoading: false,
}));

export function setWorksView(view: {
  total: number; notes: number; latest: string; hasResults: boolean; filteredOut: boolean;
}) {
  works.setState(view);
}

export function setWorksPreview(previewId: string | null, previewLoading: boolean) {
  works.setState({previewId, previewLoading});
}

export function useWorksHasResults() {
  return useStore(works, state => state.hasResults);
}

export function ProjectPreviewButton({id, enabled, toggle}: {
  id: string; enabled: boolean; toggle: () => void;
}) {
  const label = useStore(works, state => state.previewId === id
    ? (state.previewLoading ? "取消载入" : "停止试听")
    : "试听音符");
  return <button type="button" data-project-action="preview" onClick={toggle}
    aria-pressed={label !== "试听音符"} title="试听最多 12 秒的已保存音符" disabled={!enabled}>{label}</button>;
}

export function ProjectEmptyState({clear, back, demo}: {
  clear?: () => void; back?: () => void; demo?: () => void;
}) {
  const hasResults = useWorksHasResults();
  const filteredOut = useStore(works, state => state.filteredOut);
  return <div className="project-empty" id="projectEmpty" hidden={hasResults}>
    <h2>{filteredOut ? "没有匹配的作品" : "暂无作品"}</h2>
    <p>{filteredOut ? "试试其他关键词，或清除调性筛选。" : "录制一段哼唱或载入示例，识别完成后就能将它保存到这里。"}</p>
    <div className="empty-actions">
      <button className="outline-action" id="projectClearFilter" type="button" hidden={!filteredOut} onClick={clear}>清除筛选</button>
      <button className="solid-action" id="emptyBackBtn" type="button" onClick={back}>去创作台</button>
      <button className="outline-action" id="emptyDemoBtn" type="button" onClick={demo}>载入示例旋律</button>
    </div>
  </div>;
}

function LibraryStats() {
  const total = useStore(works, state => state.total);
  const notes = useStore(works, state => state.notes);
  const latest = useStore(works, state => state.latest);
  return <>
    <div><span>作品总数</span><strong id="projectTotal">{String(total).padStart(2, "0")}</strong><small>PROJECTS</small></div>
    <div><span>累计音符</span><strong id="projectNotesTotal">{String(notes).padStart(3, "0")}</strong><small>NOTES</small></div>
    <div><span>最近编辑</span><strong id="projectLatest">{latest}</strong><small>LAST EDITED</small></div>
    <div className="library-stats-note"><i /><LibraryStorageCopy /></div>
  </>;
}

export function setCloudView(view: CloudView) {
  flushSync(() => cloud.setState(view));
}

export function setSourcePlaying(sourcePlaying: boolean) {
  if (playback.getState().sourcePlaying !== sourcePlaying) {
    flushSync(() => playback.setState({sourcePlaying}));
  }
}

export function setLabNote(labNote: string) {
  if (playback.getState().labNote !== labNote) playback.setState({labNote});
}

export function AccountButton({open}: {open?: () => void}) {
  const {accountLabel, accountAction, connected} = useStore(cloud);
  return <button className={connected ? "avatar user-connected" : "avatar"} id="authBtn"
    type="button" aria-label={accountAction} onClick={open}>{accountLabel}</button>;
}

export function SourcePlayButton({toggle}: {toggle?: () => void}) {
  const playing = useStore(playback, state => state.sourcePlaying);
  return <WorkspaceButton className="source-play" id="sourcePlayBtn" type="button"
    aria-label={playing ? "暂停原始人声" : "播放原始人声"} onClick={toggle}>
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d={playing ? "M5 3h2v10H5zm4 0h2v10H9z" : "m5 3 8 5-8 5V3Z"} />
    </svg>
  </WorkspaceButton>;
}

function CloudStatus() {
  const {status, statusLabel} = useStore(cloud);
  return <span className={`save-state cloud-${status}`} id="cloudStatus"><i /> {statusLabel}</span>;
}

function LibraryStorageCopy() {
  const {libraryTitle, libraryDetail} = useStore(cloud);
  return <span id="libraryStorageCopy">{libraryTitle}<br /><small>{libraryDetail}</small></span>;
}

function LabNoteReadout() {
  const note = useStore(playback, state => state.labNote);
  return <div className="lab-note-readout" id="labNoteReadout">
    <strong>{note || "—"}</strong><span>{note ? "LIVE NOTE" : "PRESS A KEY"}</span>
  </div>;
}

function StandaloneMode() {
  const local=location.protocol==="file:";
  return <aside className="standalone-mode-note" id="standaloneModeNote" hidden={!local}>
    <strong>离线文件模式 · 真实采样已内置</strong>
    <span>可直接试听、编曲与导出 MIDI。账户数据库请使用离线包自带的启动脚本，具体见“离线使用说明”。</span>
  </aside>;
}

export function mountWorkspaceReadouts() {
  const standalone=createRoot(document.getElementById("standaloneModeHost")!);
  const authStorage=createRoot(document.getElementById("authStorageNoteHost")!);
  const toastHost=createRoot(document.getElementById("workspaceToastHost")!);
  const status = createRoot(document.getElementById("cloudStatusHost")!);
  const stats = createRoot(document.getElementById("libraryStatsHost")!);
  const note = createRoot(document.getElementById("labReadoutHost")!);
  const readout = createRoot(document.getElementById("arrangementReadoutHost")!);
  const summary = createRoot(document.getElementById("arrangementSummaryHost")!);
  flushSync(() => {
    toastHost.render(<Toast />);
    authStorage.render(<AuthStorageNote />);
    standalone.render(<StandaloneMode />);
    status.render(<CloudStatus />);
    stats.render(<LibraryStats />);
    note.render(<LabNoteReadout />);
    readout.render(<ArrangementReadout />);
    summary.render(<ArrangementSummary />);
  });
}
