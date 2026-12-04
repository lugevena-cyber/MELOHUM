type Timed = {start: number};
type Note = Timed & {duration: number};
type Track<N, C> = {notes: N[]; audioClips?: C[]};

export function arrangementPosition(now: number, startAt: number, offset: number, scale: number) {
  return offset + Math.max(0, now - startAt) / scale;
}

export function startScheduler<N extends Note, C extends Timed, T extends Track<N, C>>(options: {
  tracks: T[];
  startAt: number;
  scale: number;
  offset: number;
  end: number;
  loopStart: number | null;
  now: () => number;
  clipDuration: (clip: C) => number;
  clipStart: (clip: C, offset: number, scale: number) => number | undefined;
  playNote: (track: T, note: N & {slideProgress: number}, when: number) => void;
  playClip: (track: T, clip: C, when: number, offset: number, scale: number, end: number) => void;
  prune: () => void;
}) {
  const {tracks, scale, end, loopStart} = options;
  let {startAt, offset} = options;
  const lookahead = .35;
  const makeStreams = (from: number) => tracks.map(track => ({
    track,
    notes: track.notes.filter(note => note.start < end && note.start + note.duration > from)
      .map(note => ({...note})).sort((a,b) => a.start - b.start),
    clips: (track.audioClips ?? []).filter(clip => clip.start < end && clip.start + options.clipDuration(clip) > from)
      .map(clip => ({...clip})).sort((a,b) => a.start - b.start),
    noteIndex: 0,
    clipIndex: 0,
  }));
  const loopDuration = loopStart === null ? 0 : (end - loopStart) * scale;
  const cycle = loopStart !== null && Number.isFinite(loopDuration) && loopDuration > 0
    ? makeStreams(loopStart) : null;
  let streams = cycle && offset === loopStart ? cycle : makeStreams(offset);

  function schedulePass() {
    const clock = options.now();
    const position = arrangementPosition(clock, startAt, offset, scale);
    const horizon = offset + (clock + lookahead - startAt) / scale;
    for (const stream of streams) {
      while (stream.noteIndex < stream.notes.length && stream.notes[stream.noteIndex].start <= horizon) {
        const note = stream.notes[stream.noteIndex++];
        if (note.start + note.duration < position - .05) continue;
        const from = Math.max(offset, note.start);
        const when = Math.max(options.now() + .005, startAt + (from - offset) * scale);
        const duration = Math.min(end - from, Math.max(.025, note.start + note.duration - from)) * scale;
        options.playNote(stream.track, {...note, duration, slideProgress: (from - note.start) / note.duration}, when);
      }
    }
    for (const stream of streams) {
      while (stream.clipIndex < stream.clips.length && stream.clips[stream.clipIndex].start <= horizon) {
        const clip = stream.clips[stream.clipIndex++];
        const from = options.clipStart(clip, offset, scale);
        if (from === undefined || clip.start + options.clipDuration(clip) < position - .05) continue;
        const when = Math.max(options.now() + .005, startAt + (from - offset) * scale);
        options.playClip(stream.track, clip, when, offset, scale, end);
      }
    }
  }

  function schedule() {
    schedulePass();
    if (cycle && loopStart !== null) {
      let nextAt = startAt + (end - offset) * scale;
      while (nextAt <= options.now() + lookahead) {
        const skipped = Math.max(0, Math.floor((options.now() - nextAt) / loopDuration));
        startAt = nextAt + skipped * loopDuration;
        offset = loopStart;
        streams = cycle;
        for (const stream of streams) stream.noteIndex = stream.clipIndex = 0;
        schedulePass();
        nextAt = startAt + loopDuration;
      }
    }
    options.prune();
  }
  schedule();
  return window.setInterval(schedule, 25);
}
