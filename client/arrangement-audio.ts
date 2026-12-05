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

type PlaybackTrack<C> = Track<Note, C> & { id: string; solo?: boolean; muted?: boolean };
type Loop = { start: number; end: number; trackIds?: readonly string[] | null };

export function planPlayback<C extends Timed, T extends PlaybackTrack<C>>(options: {
  tracks: T[];
  selected: T | undefined | null;
  loop: Loop | null;
  auditionIds: ReadonlySet<string> | null;
  auditionEnd?: number;
  duration: number;
  offset: number;
  clipDuration: (clip: C) => number;
  hasContent: (track: T) => boolean;
}) {
  const {auditionIds, loop, offset, hasContent, clipDuration} = options;
  const end = options.auditionEnd ?? loop?.end ?? options.duration;
  const selected = loop && !loop.trackIds ? options.selected : null;
  const selectedIds = loop?.trackIds ? new Set(loop.trackIds) : null;
  const hasSolo = options.tracks.some(track => track.solo);
  const tracks = options.tracks.filter(track => {
    if (auditionIds) {
      return auditionIds.has(track.id) && (
        track.notes.some(note => note.start < end && note.start + note.duration > offset) ||
        (track.audioClips ?? []).some(clip => clip.start < end && clip.start + clipDuration(clip) > offset)
      );
    }
    return !track.muted && (selectedIds ? selectedIds.has(track.id) :
      selected ? track === selected : !hasSolo || track.solo) && hasContent(track);
  });
  return {tracks, end, selected, selectedIds};
}

export function playbackOffset(offset: number, duration: number, loop: Loop | null) {
  const position = Math.max(0, Math.min(duration - .01, offset));
  return loop && (position < loop.start || position >= loop.end) ? loop.start : position;
}

export function followPlayback(options: {
  now: () => number;
  startAt: number;
  offset: number;
  scale: number;
  end: number;
  loopStart?: number;
  isPlaying: () => boolean;
  seek: (position: number) => void;
  stop: () => void;
  setFrame: (handle: number) => void;
}) {
  const {startAt, offset, scale, end, loopStart} = options;
  const loopLength = loopStart === undefined ? 0 : end - loopStart;
  const looping = loopLength > 0;
  function finish() {
    if (options.isPlaying()) options.stop();
  }
  function tick() {
    if (!options.isPlaying()) return;
    const position = arrangementPosition(options.now(), startAt, offset, scale);
    const playhead = looping && loopStart !== undefined && position >= end
      ? loopStart + (position - end) % loopLength : Math.min(position, end);
    options.seek(playhead);
    if (looping || position < end) options.setFrame(window.requestAnimationFrame(tick));
    else finish();
  }
  options.setFrame(window.requestAnimationFrame(tick));
  return looping ? undefined : window.setTimeout(finish, (end - offset) * scale * 1000 + 480);
}

export function scheduleRecordedClip(options: {
  context: BaseAudioContext;
  buffer?: AudioBuffer;
  source: { offset: number; duration: number; from: number } | null;
  when: number;
  end: number;
  scale: number;
  destination: () => AudioNode;
}) {
  const {context, buffer, source: range, when, end, scale} = options;
  if (!buffer || !range) return;
  const duration = Math.min(range.duration, buffer.duration - range.offset, (end - range.from) * scale);
  if (duration <= 0) return;
  const source: AudioBufferSourceNode & { meldEnded?: boolean } = context.createBufferSource();
  const level = context.createGain();
  source.buffer = buffer;
  source.connect(level);
  level.connect(options.destination());
  source.onended = () => {
    source.meldEnded = true;
    source.disconnect();
    level.disconnect();
  };
  source.start(when, range.offset, duration);
  source.stop(when + duration + .02);
  return source;
}
