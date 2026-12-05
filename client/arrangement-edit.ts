type Timed = { start: number };
type Clip = Timed & { peaks?: readonly number[] };
type Track = {
  id: string;
  name: string;
  notes?: Timed[];
  audioClips?: Clip[];
  midiDrafts?: Timed[];
};

export function snapshot(track: Pick<Track, "notes" | "audioClips" | "midiDrafts">) {
  return {
    notes: (track.notes ?? []).map(note => ({ ...note })),
    audioClips: (track.audioClips ?? []).map(clip => ({ ...clip, peaks: [...(clip.peaks ?? [])] })),
    midiDrafts: (track.midiDrafts ?? []).map(draft => ({ ...draft })),
  };
}

type Content = ReturnType<typeof snapshot>;
type Action<T extends Track> =
  | { kind: 'shift'; trackId: string; before: Content; after: Content }
  | { kind: 'rename'; trackId: string; before: string; after: string }
  | { kind: 'delete'; before: string[]; removed: T[] }
  | { kind: 'order'; before: string[]; after: string[] };

const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

export function contentStart(track: Track) {
  const entries = [...(track.notes ?? []), ...(track.audioClips ?? [])];
  return entries.length ? Math.min(...entries.map(item => item.start)) : 0;
}

export function shiftContent(content: Content, amount: number): Content {
  const entries = [...content.notes, ...content.audioClips, ...content.midiDrafts];
  const minimum = entries.length ? Math.min(...entries.map(entry => entry.start)) : 0;
  const delta = Math.max(-minimum, Math.min(7200, amount));
  const shift = <T extends Timed>(entry: T) => ({
    ...entry, start: delta ? Math.round((entry.start + delta) * 10000) / 10000 : entry.start,
  });
  return { notes: content.notes.map(shift), audioClips: content.audioClips.map(shift), midiDrafts: content.midiDrafts.map(shift) };
}

export function moveTrack<T extends Track>(tracks: T[], id: string, index: number) {
  const from = tracks.findIndex(track => track.id === id);
  const to = Math.max(0, Math.min(tracks.length - 1, Math.round(index)));
  if (from < 0 || to === from) return false;
  const [track] = tracks.splice(from, 1);
  tracks.splice(to, 0, track);
  return true;
}

export function dragDelta(start: number, end: number, delta: number, edge?: 'start' | 'end') {
  const minSpan = Math.min(.03, end - start);
  if (edge === 'start') return Math.max(0, Math.min(end - start - minSpan, delta));
  if (edge === 'end') return Math.min(0, Math.max(start + minSpan - end, delta));
  return Math.max(-start, Math.min(7200 - end, delta));
}

export function createHistory<T extends Track>() {
  let projectId: string | null | undefined;
  const undo: Action<T>[] = [];
  const redo: Action<T>[] = [];
  function useProject(id: typeof projectId) {
    if (id === projectId) return;
    projectId = id;
    undo.length = redo.length = 0;
  }

  function step(forward: boolean, tracks: T[], hooks: {
    stop: () => void;
    releaseKeys: () => void;
    clearSelection: (removed: ReadonlySet<string>) => void;
    clone: (track: T) => T;
  }): { tracks: T[] } | { error: string } | undefined {
    const source = forward ? redo : undo;
    const target = forward ? undo : redo;
    const action = source.at(-1);
    if (!action) return;
    let result = tracks;

    if (action.kind === 'shift' || action.kind === 'rename') {
      const track = tracks.find(item => item.id === action.trackId);
      const expected = forward ? action.before : action.after;
      if (action.kind === 'shift') {
        if (!track || !same(snapshot(track), expected)) return { error: '音轨内容已有后续修改，不能撤销这次移动' };
        hooks.stop();
        Object.assign(track, snapshot(forward ? action.after : action.before));
      } else {
        if (!track || track.name !== expected) return { error: '音轨名称已变化' };
        track.name = forward ? action.after : action.before;
      }
    } else if (action.kind === 'delete') {
      hooks.releaseKeys();
      hooks.stop();
      const ids = new Set(action.removed.map(track => track.id));
      if (forward) {
        if (action.removed.some(saved => !same(tracks.find(track => track.id === saved.id), saved))) {
          return { error: '恢复的音轨已有修改，不能重做删除' };
        }
        result = tracks.filter(track => !ids.has(track.id));
        hooks.clearSelection(ids);
      } else {
        const byId = new Map([...action.removed.map(hooks.clone), ...tracks].map(track => [track.id, track]));
        const previousIds = new Set(action.before);
        result = [...action.before.flatMap(id => byId.has(id) ? [byId.get(id)!] : []),
          ...tracks.filter(track => !previousIds.has(track.id))];
      }
    } else {
      const expected = forward ? action.before : action.after;
      if (!same(tracks.map(track => track.id), expected)) return { error: '音轨已有后续修改，不能恢复这次排序' };
      const byId = new Map(tracks.map(track => [track.id, track]));
      result = (forward ? action.after : action.before).map(id => byId.get(id)!);
    }

    source.pop();
    target.push(action);
    return { tracks: result };
  }

  return {
    useProject, step,
    get canUndo() { return undo.length > 0; },
    get canRedo() { return redo.length > 0; },
    record(action: Action<T>) {
      undo.push(action);
      if (undo.length > 80) undo.shift();
      redo.length = 0;
    },
  };
}
