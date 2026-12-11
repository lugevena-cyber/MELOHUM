import { createStore,useStore } from "zustand";

const feedback=createStore(()=>({
  loading:"正在载入原曲采样…",lab:"等待你的第一次触碰",
  library:"鼓按频段起音分类；军鼓与拍手、踩镲与其他高频打击可能混淆。贝斯采样保留低频与延音，吉他采样保留分离片段的起音和尾音，可能夹有串音。",
  studyStatus:"正在准备本机音频…",studyLocked:true,studyMax:undefined as number|undefined,
  stemStatus:"正在检查分轨文件…",stemReady:false,stemBusy:false,stemRetry:false,stemRestore:false,
  scoreSummary:"",scale:"",editable:false,
  scoreNote:"拖动音符可改时间和音高，右端改时长；候选修改可试听并加入音轨。鼓点按鼓件行切换。",
}));
export const setSourceFeedback=feedback.setState;
export const useSourceFeedback=<T,>(select:(state:ReturnType<typeof feedback.getState>)=>T)=>useStore(feedback,select);

export function SourceLoading() {
  const status=useSourceFeedback(state=>state.loading);
  return <p id="hongKongLibraryLoading" role="status" hidden={!status}>{status}</p>;
}

export function LabAuditionStatus() {
  return <span id="labStatusText">{useSourceFeedback(state=>state.lab)}</span>;
}

export function SourceLibraryStatus() {
  return <output id="sourceLibraryStatus" aria-live="polite">{useSourceFeedback(state=>state.library)}</output>;
}

export function SourceScoreSummary() {
  return <p id="sourceScoreSummary">{useSourceFeedback(state=>state.scoreSummary)}</p>;
}

export function SourceScoreActions({playOriginal,playNotes,addNotes}: {
  playOriginal:()=>void;playNotes:()=>void;addNotes:()=>void;
}) {
  const editable=useSourceFeedback(state=>state.editable);
  const note=useSourceFeedback(state=>state.scoreNote);
  const scale=useSourceFeedback(state=>state.scale);
  return <>
    <div className="source-score-actions">
      <button id="sourceScoreOriginal" onClick={playOriginal} type="button">▶ 对照本段声部原声</button>
      <button id="sourceScoreNotes" onClick={playNotes} type="button" disabled={!editable}>▶ 用音色库演奏本段候选</button>
      <button id="sourceScoreAdd" onClick={addNotes} type="button" disabled={!editable}>＋ 将本段候选音符加入新轨</button>
    </div>
    <output id="sourceScoreNote" aria-live="polite">{note}</output>
    <div className="source-pitch-classes" id="sourcePitchClasses">{scale}</div>
  </>;
}
