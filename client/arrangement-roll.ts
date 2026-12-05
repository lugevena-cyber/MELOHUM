import type { KeyInput, PianoRollNote } from './piano-roll-core';
import type { mount } from './piano-roll';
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
  trackSelect: HTMLSelectElement;
  expand: HTMLButtonElement;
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
  const { inline, trackSelect, expand, empty, demo } = options;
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
  let trackChoices: string | undefined;
  let auditionRequest = 0;

  function trackFromUrl() {
    return new URLSearchParams(location.hash.slice(1)).get('track');
  }

  function resetEditor() {
    roll?.destroy();
    roll = undefined;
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
    const title = document.createElement('h3');
    title.textContent = asset ? 'Night Pocket 成品音轨' : '原声音轨';
    const explanation = document.createElement('p');
    explanation.textContent = asset ? '载入原始曲谱后，可在钢琴帘编辑本轨音高、音阶和节奏。' :
      '这是录音波形。请在原曲声部钢琴帘校正候选音符，再将候选加入采样演奏轨。';
    host.append(title, explanation);
    if (asset) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'solid-action';
      button.textContent = '载入可编辑音符';
      button.onclick = () => demo.load(asset);
      host.append(button);
    }
  }

  function render() {
    const tracks = options.tracks();
    const fullTrack = tracks.find(track => track.id === trackFromUrl());
    page.hidden = !fullTrack;
    document.body.classList.toggle('editing-track-detail', Boolean(fullTrack));

    const choices = JSON.stringify(tracks.map(({ id, name }) => [id, name]));
    if (trackChoices !== choices) {
      trackSelect.replaceChildren(...tracks.map(track => new Option(track.name, track.id)));
      trackChoices = choices;
    }
    const selected = options.selected();
    trackSelect.value = selected?.id ?? '';
    trackSelect.disabled = expand.disabled = !selected || options.locked();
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
    if (!roll) host.replaceChildren();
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

  trackSelect.addEventListener('change', () => options.select(trackSelect.value));
  expand.addEventListener('click', () => open(trackSelect.value));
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
