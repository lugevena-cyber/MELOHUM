import { WorkspaceButton } from "./workspace-command";
import type { ComponentPropsWithoutRef } from "react";
import { createStore, useStore } from "zustand";
import { SelectOptions } from "./workspace-options";
import type { OptionGroup, SelectOption } from "./workspace-options";

type Panel = {
  trackId: string;
  instrument: string;
  tracks: SelectOption[];
  instruments: OptionGroup[];
  recording: boolean;
  preparing: boolean;
  canUndo: boolean;
  hasContent: boolean;
  hasNotes: boolean;
  hasAudio: boolean;
  status: string;
};

const panel = createStore<Panel>(() => ({
  trackId: "", instrument: "piano", tracks: [], instruments: [],
  recording: false, preparing: false, canUndo: false, hasContent: false, hasNotes: false, hasAudio: false,
  status: "选择待录音轨，开始演奏",
}));
const keyboard = createStore(() => ({drum: false, octave: 3, sounding: new Set<number>()}));

export const setPerformancePanel = panel.setState;
export const setPerformanceKeyboard = keyboard.setState;
export const usePerformancePanel = <T,>(select: (state: Panel) => T) => useStore(panel,select);
export const useRecordingLock = () => usePerformancePanel(state => state.recording || state.preparing);
export const usePerformanceSounding = (midi: number) => useStore(keyboard,state => state.sounding.has(midi));

export function PerformanceStatus() {
  return <output id="performanceStatus" aria-live="polite">{usePerformancePanel(state => state.status)}</output>;
}

export function RecordingOptions({selectTrack,selectInstrument,changeBeat}: {
  selectTrack?: (id: string) => void; selectInstrument?: (id: string) => void; changeBeat?: () => void;
}) {
  const {trackId,instrument,tracks,instruments,recording,preparing} = useStore(panel);
  const disabled = !trackId || recording || preparing;
  return <>
    <label>待录音轨<select id="arrangeInputTrack" aria-label="待录音轨" value={trackId} disabled={disabled}
      onChange={event=>selectTrack?.(event.currentTarget.value)}>
      <SelectOptions groups={[{options:tracks}]} />
    </select></label>
    <label>音色<select id="arrangeInputInstrument" aria-label="待录音轨音色" value={instrument} disabled={disabled}
      onChange={event=>selectInstrument?.(event.currentTarget.value)}>
      <SelectOptions groups={instruments} />
    </select></label>
    <label>开始拍（1=开头）<input id="arrangeRecordBeat" type="number" min="1" max="999" defaultValue="1" step="1"
      aria-label="录制开始拍（1=开头）" disabled={disabled} onInput={changeBeat} /></label>
    <label>录制方式<select id="arrangeRecordMode" aria-label="录制方式" disabled={disabled}>
      <option value="overdub">叠录 · 保留原音符</option><option value="replace">重录 · 替换选中轨</option>
    </select></label>
    <label className="inline-check"><input id="arrangeRecordQuantize" type="checkbox" defaultChecked disabled={disabled} /> 1/16 量化</label>
    <label className="inline-check"><input id="arrangeRecordBacking" type="checkbox" defaultChecked disabled={disabled} /> 播放已有声部</label>
  </>;
}

export function RecordButton({toggle}: {toggle?: () => void}) {
  const {trackId,recording,preparing} = useStore(panel);
  return <WorkspaceButton className={`record-take-button${recording?" recording":""}`} id="arrangeRecordBtn" type="button"
    disabled={!trackId || preparing} onClick={toggle}>{recording ? "■ 停止录制" : "● 开始录制"}</WorkspaceButton>;
}

export function TakeButton({undo,run}: {undo?: boolean; run?: () => void}) {
  const disabled = usePerformancePanel(state => undo ? state.recording || state.preparing || !state.canUndo : !state.recording);
  return <WorkspaceButton id={undo ? "arrangeUndoTakeBtn" : "arrangeCancelTakeBtn"} type="button" disabled={disabled} onClick={run}>
    {undo ? "↶ 撤销写入" : "取消本次"}
  </WorkspaceButton>;
}

export function ArrangementExportButton({top,run}: {top?: boolean; run?: () => void}) {
  const {hasNotes,hasAudio,recording,preparing} = useStore(panel);
  const locked = recording || preparing;
  const title = locked ? "停止录制后可导出 MIDI" :
    hasAudio ? "MIDI 只包含可编辑音符，原声片段不会导出" : "导出可编辑音符为多轨 MIDI";
  return <WorkspaceButton className={top ? "arrangement-export-shortcut" : undefined}
    id={top ? "arrangementExportTopBtn" : "arrangeExportBtn"} type="button" disabled={locked || !hasNotes}
    title={title} onClick={run}>导出多轨 MIDI</WorkspaceButton>;
}

export function ArrangementSaveButton({save}: {save?: () => void}) {
  const disabled = usePerformancePanel(state => state.recording || state.preparing || !state.hasContent);
  return <WorkspaceButton className="outline-action" id="arrangeSaveBtn" type="button" disabled={disabled} onClick={save}>保存编曲</WorkspaceButton>;
}

export function RecordingLockedButton(props: ComponentPropsWithoutRef<"button">) {
  const locked = useRecordingLock();
  return <WorkspaceButton {...props} disabled={locked || props.disabled} />;
}

export function RecordingLockedInput(props: ComponentPropsWithoutRef<"input">) {
  const locked = useRecordingLock();
  return <input {...props} disabled={locked || props.disabled} />;
}

export function OctaveControls({up,down}: {up?: () => void; down?: () => void}) {
  const {drum,octave} = useStore(keyboard);
  return <div className="performance-octave" id="arrangeOctaveControls" hidden={drum}>
    <button id="arrangeOctaveDown" type="button" aria-label="键盘降低八度" disabled={octave <= 1} onClick={down}>−</button>
    <span id="arrangeKeyboardRange">C{octave} — C{octave+2}</span>
    <button id="arrangeOctaveUp" type="button" aria-label="键盘升高八度" disabled={octave >= 5} onClick={up}>＋</button>
  </div>;
}

export function PerformanceKeyboardHosts() {
  const drum = useStore(keyboard,state => state.drum);
  return <>
    <div className="performance-keyboard-scroll" id="arrangeKeyboardScroll" hidden={drum}>
      <div className="performance-keyboard" id="arrangeKeyboard" tabIndex={0} role="group" aria-label="编曲演奏键盘"></div>
    </div>
    <div className="drum-pad-grid" id="arrangeDrumPads" role="group" aria-label="鼓组打击垫" hidden={!drum}></div>
  </>;
}
