import type { KeyInput, PianoRollNote } from './piano-roll-core';
import type { mount } from './piano-roll';
import { createInlineRollControls, mountAudioTrackSummary } from './arrangement-roll-header';
import type { createArrangementRollHeader } from './arrangement-roll-header';

type Track = {
  id: string;
  name: string;
  notes: PianoRollNote[];
  audioClips?: Array<{ audioAssetId?: string }>;
  midiDrafts?: unknown[];
};
type Pad = { midi: number; name: string };
type Header = ReturnType<typeof createArrangementRollHeader>;

type ArrangementRollOptions<T extends Track> = {
  inline: HTMLElement;
  trackControls: HTMLElement;
  empty: HTMLElement;
  tracks: () => readonly T[];
  selected: () => T | undefined | null;
  select: (id: string) => void;
  showingArrangement: () => boolean;
  locked: () => boolean;
  mount: typeof mount;
  getKey: (track: T) => KeyInput;
  setKey: (track: T, key: KeyInput) => void;
  getBpm: () => number;
  getPlayhead: () => number;
  getPads: (track: T) => Pad[] | null;
  usesDx7: (track: T) => boolean;
  onBegin: () => void;
  onChange: () => void;
  play: (start?: number) => void;
  stop: () => void;
  audition: (track: T, midi: number, stillCurrent: () => boolean) => Promise<void>;
  demo: {
    owns: (id: string) => boolean;
    hasPhrasingUpgrade: () => boolean;
    load: (id?: string) => void;
  };
};

export function createArrangementRoll<T extends Track>(options: ArrangementRollOptions<T>) {
  const {inline,trackControls,empty,demo}=options;
  const renderTrackControls=createInlineRollControls(trackControls,options.select,open);
  const page = document.createElement('main');
  page.className = 'track-detail-page roll-workspace';
  page.hidden = true;
  const header = document.createElement('header');
  header.className = 'roll-workspace-header';
  const host = document.createElement('section');
  host.className = 'arrangement-note-editor';
  page.append(header, host);
  document.body.append(page);

  let roll: ReturnType<typeof mount> | undefined;
  let rollHeader: Header | undefined;
  let focusBack = false;
  let currentId: string | undefined;
  let audioSummary: (()=>void) | undefined;
  let auditionRequest = 0;

  function trackFromUrl() {
    return new URLSearchParams(location.hash.slice(1)).get('track');
  }

  function resetEditor() {
    roll?.destroy();
    roll = undefined;
    audioSummary?.();
    audioSummary = undefined;
    host.replaceChildren();
  }

  function open(id: string) {
    if (options.locked() || !options.tracks().some(track => track.id === id)) return;
    options.select(id);
    const url = new URL(location.href);
    url.hash = new URLSearchParams({ track: id }).toString();
    history.pushState({ ...history.state, melohumTrack: true }, '', url);
    focusBack = true;
    render();
  }

  function back() {
    if (history.state?.melohumTrack) {
      history.back();
      return;
    }
    const url = new URL(location.href);
    url.hash = '';
    history.replaceState(history.state, '', url);
    render();
  }

  function renderAudioTrack(track: T) {
    resetEditor();
    const asset = track.audioClips?.find(clip => clip.audioAssetId && demo.owns(clip.audioAssetId))?.audioAssetId;
    audioSummary=mountAudioTrackSummary(host,asset ? ()=>demo.load(asset) : undefined);
  }

  function render() {
    const tracks = options.tracks();
    const fullTrack = tracks.find(track => track.id === trackFromUrl());
    page.hidden = !fullTrack;
    document.body.classList.toggle('editing-track-detail', Boolean(fullTrack));

    const selected = options.selected();
    renderTrackControls(tracks.map(({id,name})=>({id,name})),selected?.id,options.locked());
    if (!fullTrack && !options.showingArrangement()) return;

    const track = fullTrack ?? selected;
    const destination = fullTrack ? page : inline;
    if (host.parentElement !== destination) destination.append(host);
    empty.hidden = Boolean(track);
    if (!track || track.id !== currentId) resetEditor();
    currentId = track?.id;
    if (!track) return;

    if (fullTrack && rollHeader) {
      rollHeader.render({ title: track.name, canSmooth: demo.hasPhrasingUpgrade() });
      if (focusBack) {
        rollHeader.focusBack();
        focusBack = false;
      }
    }
    if (track.audioClips?.length && !track.notes.length && !track.midiDrafts?.length) {
      renderAudioTrack(track);
      return;
    }
    if (!roll) resetEditor();
    const pads = options.getPads(track);
    const editor = {
      owner: track.id,
      title: fullTrack ? '钢琴卷帘' : '',
      getNotes: () => track.notes,
      getKey: () => options.getKey(track),
      setKey: (key: KeyInput) => options.setKey(track, key),
      getBpm: options.getBpm,
      locked: options.locked,
      disableSlide: options.usesDx7(track),
      lanes: pads?.map(pad => pad.midi),
      laneNames: pads ? Object.fromEntries(pads.map(pad => [pad.midi, pad.name])) : null,
      onBegin: options.onBegin,
      onChange: options.onChange,
      directTonic: true,
      auditionPitch: fullTrack ? (midi: number) => {
        const request = ++auditionRequest;
        void options.audition(track, midi, () => request === auditionRequest && !page.hidden &&
          trackFromUrl() === track.id && currentId === track.id);
      } : undefined,
    };
    if (roll) roll.update(editor);
    else roll = options.mount(host, editor);
    roll.setPlayhead(options.getPlayhead());
  }

  window.addEventListener('popstate', render);
  window.addEventListener('hashchange', render);
  render();

  return {
    render,
    open,
    connectHeader(createHeader: typeof createArrangementRollHeader) {
      rollHeader = createHeader(header, {
        back,
        togglePlay: () => options.play(roll?.visibleStart()),
        stop: options.stop,
        smooth: () => demo.load(),
      });
      render();
    },
    activeTrack: () => options.tracks().find(track => track.id === currentId),
    highlightMidi: (midi: number, on: boolean) => roll?.highlightMidi(midi, on),
    setPlayhead: (time: number) => roll?.setPlayhead(time),
    editFrom(start: number, duration: number) {
      if (!roll) return;
      roll.editFrom(start, duration);
      host.scrollIntoView({ block: 'nearest' });
    },
  };
}
