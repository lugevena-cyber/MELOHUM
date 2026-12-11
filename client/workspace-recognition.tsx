import { useState } from "react";
import { createStore, useStore } from "zustand";
import { SelectOptions } from "./workspace-options";
import type { SelectOption } from "./workspace-options";

type RecognitionState = {
  busy: boolean;
  instrumentMode: boolean;
  instrument: string;
  onsetFirst: boolean;
  hint: string;
  result: string;
  canReanalyze: boolean;
  canUndo: boolean;
  hits: {start: number}[];
};

const recognition = createStore<RecognitionState>(() => ({
  busy: false, instrumentMode: false, instrument: "guitar", onsetFirst: false,
  hint: "", result: "当前结果：尚未解析", canReanalyze: false, canUndo: false, hits: [],
}));
const catalog = createStore<{instruments: SelectOption[]; pitches: SelectOption[]}>(() => ({instruments: [], pitches: []}));

export function updateRecognitionView(view: RecognitionState) {
  recognition.setState(view);
}

export function setRecognitionOptions(instruments: SelectOption[], pitches: SelectOption[]) {
  catalog.setState({instruments, pitches});
}

export function RecognitionControls({onMode, onInstrument, onOnset, reanalyze, undo}: {
  onMode?: (mode: string) => void; onInstrument?: (id: string) => void;
  onOnset?: (onset: boolean) => void; reanalyze?: () => void; undo?: () => void;
}) {
  const {busy, instrumentMode, instrument, onsetFirst, hint, result, canReanalyze, canUndo} = useStore(recognition);
  const instruments = useStore(catalog, state => state.instruments);
  return <section className="recognition-controls" aria-label="选择输入识别方式" id="studioRecognitionControls">
    <label>输入方式
      <select id="recognitionMode" value={instrumentMode ? "instrument" : "vocal"} disabled={busy}
        onChange={event => onMode?.(event.currentTarget.value)}>
        <option value="vocal">人声哼唱</option><option value="instrument">模仿乐器</option>
      </select>
    </label>
    <label id="recognitionInstrumentField" hidden={!instrumentMode}>模仿对象（识别方式）
      <select id="recognitionInstrument" value={instrument} disabled={busy}
        onChange={event => onInstrument?.(event.currentTarget.value)}>
        <SelectOptions groups={[{options: instruments}]} />
      </select>
    </label>
    <label className="recognition-onset">
      <input id="recognitionOnsetFirst" type="checkbox" checked={onsetFirst} disabled={busy}
        onChange={event => onOnset?.(event.currentTarget.checked)} /> 按每次发声识别（如 Bang）
    </label>
    <small>以第一个稳定音高为准，延音不拆分；连奏旋律可关闭。</small>
    <p id="recognitionHint">{hint}</p>
    <small>识别方式不改变回放音色；拨弦音节先识别节奏，再确定音高。</small>
    <output id="recognitionResultMode" aria-live="polite">{result}</output>
    <button id="recognitionReanalyze" type="button" disabled={busy || !canReanalyze} onClick={reanalyze}>按此模式重新解析原声</button>
    <button id="recognitionUndo" type="button" title="可退回最近 5 次解析，音符编辑仍用 Ctrl / ⌘ Z"
      hidden={!canUndo} disabled={busy} onClick={undo}>撤销解析</button>
  </section>;
}

export function RhythmReview({assign}: {assign?: (index: number, midi: number) => void}) {
  const hits = useStore(recognition, state => state.hits);
  const busy = useStore(recognition, state => state.busy);
  const pitches = useStore(catalog, state => state.pitches);
  const [pitch, setPitch] = useState("60");
  return <section id="rhythmReview" className="rhythm-review" aria-label="未定音高的节奏起音" hidden={!hits.length}>
    <strong id="rhythmReviewSummary">{hits.length} 个节奏起音未检测到明确音高</strong>
    <p>“嚓、咔”等闷音先保留节奏，不猜音高。选择音高后，点击标记加入可编辑旋律。</p>
    <label>为标记指定音高
      <select id="rhythmPitch" aria-label="为节奏标记指定音高" disabled={busy} value={pitch}
        onChange={event => setPitch(event.currentTarget.value)}>
        <SelectOptions groups={[{options: pitches}]} />
      </select>
    </label>
    <div id="rhythmHitList" className="rhythm-hit-list">
      {hits.map(({start}, index) => (
        <button key={index} type="button" data-rhythm-index={index} disabled={busy} onClick={() => assign?.(index, Number(pitch))}>
          {start.toFixed(2)}s ＋补音高
        </button>
      ))}
    </div>
  </section>;
}
