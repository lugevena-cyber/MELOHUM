import { WorkspaceButton } from "./workspace-command";
import { createPortal, flushSync } from "react-dom";
import { createStore, useStore } from "zustand";

type Bounds = {left: number; top: number; width: number; height: number};
type SelectedTrack = {id: string; name: string};
const selection = createStore(() => ({
  enabled: false,
  tracks: [] as SelectedTrack[],
  marquee: null as Bounds | null,
}));

export function setSelectedTracks(tracks: SelectedTrack[]) {
  selection.setState({tracks});
}

export function setSelectionTool(enabled: boolean) {
  selection.setState({enabled});
}

export function setSelectionMarquee(marquee: Bounds | null) {
  selection.setState({marquee});
}

export function useAiSelected(id: string) {
  return useStore(selection, state => state.tracks.some(track => track.id === id));
}

export function SelectionToolButton({toggle}: {toggle?: () => void}) {
  const enabled = useStore(selection, state => state.enabled);
  return <WorkspaceButton id="aiTrackSelectTool" type="button" aria-pressed={enabled}
    title="点击或拖框选轨，Ctrl / Command 多选；点击时间线外取消选轨" onClick={toggle}>选择</WorkspaceButton>;
}

export function SelectionScope() {
  const tracks = useStore(selection, state => state.tracks);
  const marquee = useStore(selection, state => state.marquee);
  return <>
    <output id="aiTrackScope" aria-live="polite">
      {tracks.length ? `已选 ${tracks.length} 轨 · ${tracks.map(track => track.name).join("、")}` : "未选择轨道"}
    </output>
    {marquee && createPortal(<div className="ai-track-marquee" style={marquee} />, document.body)}
  </>;
}

type Drag = {
  pointer: number; x: number; y: number; moved: boolean; initial: string[]; row?: string;
};

export function bindTrackMarquee(host: HTMLElement, actions: {
  locked: () => boolean; selected: () => string[]; select: (ids: string[]) => void;
}) {
  let drag: Drag | null = null;
  let suppress = false;
  host.addEventListener("pointerdown", event => {
    const target = event.target;
    const additive = event.ctrlKey || event.metaKey;
    if (drag || !selection.getState().enabled || actions.locked() || event.button !== 0 || !(target instanceof Element) ||
        target.closest("button,input,select,textarea,a") ||
        (!additive && target.closest("[data-timeline-region],[data-track-drag]"))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    drag = {
      pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false,
      initial: additive ? actions.selected() : [],
      row: target.closest<HTMLElement>("[data-track-id]")?.dataset.trackId,
    };
    host.setPointerCapture(event.pointerId);
  }, true);
  host.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.pointer) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const left = Math.min(drag.x, event.clientX);
    const right = Math.max(drag.x, event.clientX);
    const top = Math.min(drag.y, event.clientY);
    const bottom = Math.max(drag.y, event.clientY);
    if (!drag.moved && Math.hypot(right - left, bottom - top) < 5) return;
    drag.moved = true;
    const hits = [...host.querySelectorAll<HTMLElement>("[data-track-id]")].flatMap(row => {
      const bounds = row.getBoundingClientRect();
      const intersects = bounds.right > left && bounds.left < right && bounds.bottom > top && bounds.top < bottom;
      return intersects && row.dataset.trackId ? [row.dataset.trackId] : [];
    });
    setSelectionMarquee({left, top, width: right - left, height: bottom - top});
    actions.select([...new Set([...drag.initial, ...hits])]);
  }, true);

  function finish(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointer) return;
    const {initial, moved, row} = drag;
    drag = null;
    flushSync(() => setSelectionMarquee(null));
    if (event.type !== "pointerup") actions.select(initial);
    else if (!moved) {
      const ids = new Set(initial);
      if (row && !ids.delete(row)) ids.add(row);
      actions.select([...ids]);
    }
    if (host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId);
    suppress = true;
    setTimeout(() => { suppress = false; }, 0);
    event.stopImmediatePropagation();
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
    host.addEventListener(event, finish, true);
  }
  host.addEventListener("click", event => {
    if (!suppress) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}
