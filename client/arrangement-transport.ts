type TransportState = {
  baseBpm: number;
  bpm: number;
  duration: number;
  isPlaying: boolean;
  playhead: number;
};

type TransportOptions = {
  state: TransportState;
  line: HTMLElement;
  ruler: HTMLElement;
  handle: HTMLButtonElement;
  time: HTMLOutputElement;
  isRecording: () => boolean;
  formatTime: (position: number) => string;
  notifyRecording: () => void;
  stop: () => void;
  play: (position: number) => void;
  updatePosition: (position: number) => void;
};

type PointerSeek = {
  pointerId: number;
  target: HTMLElement;
  wasPlaying: boolean;
  start: number;
};

export function createArrangementTransport({
  state, line, ruler, handle, time, isRecording, formatTime, notifyRecording, stop, play, updatePosition,
}: TransportOptions) {
  let drag: PointerSeek | null = null;
  let listening = false;

  function render() {
    const scale = state.baseBpm / state.bpm;
    const seconds = state.playhead * scale;
    const label = formatTime(seconds);
    handle.setAttribute('aria-valuemin', '0');
    handle.setAttribute('aria-valuemax', String(Math.round(state.duration * scale * 100) / 100));
    handle.setAttribute('aria-valuenow', String(Math.round(seconds * 100) / 100));
    handle.setAttribute('aria-valuetext', label);
    time.textContent = label;
  }

  function seek(position: number, resume = false) {
    if (isRecording()) {
      notifyRecording();
      return false;
    }
    const next = Math.max(0, Math.min(state.duration, Number(position) || 0));
    stop();
    updatePosition(next);
    if (resume && next < state.duration - .02) play(next);
    return true;
  }

  function timeAtPointer(event: PointerEvent) {
    const rect = ruler.getBoundingClientRect();
    const fraction = (event.clientX - rect.left) / Math.max(1, rect.width);
    return Math.max(0, Math.min(state.duration, fraction * state.duration));
  }

  function beginSeek(event: PointerEvent, target: HTMLElement) {
    if (event.button !== 0 || drag) return;
    if (isRecording()) {
      notifyRecording();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const {isPlaying, playhead} = state;
    stop();
    drag = {pointerId: event.pointerId, target, wasPlaying: isPlaying, start: playhead};
    target.setPointerCapture(event.pointerId);
    handle.focus({preventScroll: true});
    line.classList.add('seeking');
    if (target === ruler) updatePosition(timeAtPointer(event));
  }

  function moveSeek(event: PointerEvent) {
    if (drag?.pointerId !== event.pointerId) return;
    event.preventDefault();
    updatePosition(timeAtPointer(event));
  }

  function endSeek(event?: PointerEvent, cancel = false) {
    if (!drag || (event && event.pointerId !== drag.pointerId)) return;
    event?.preventDefault();
    event?.stopPropagation();
    const {target, pointerId, start, wasPlaying} = drag;
    drag = null;
    line.classList.remove('seeking');
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
    seek(cancel ? start : state.playhead, wasPlaying);
  }

  function keySeek(event: KeyboardEvent) {
    const key = event.key;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (key === 'Escape') {
      endSeek(undefined, true);
      return;
    }
    const step = 60 / state.baseBpm * (event.shiftKey ? 4 : 1);
    const next = key === 'Home' ? 0 : key === 'End' ? state.duration :
      state.playhead + (key === 'ArrowRight' ? step : -step);
    seek(next, state.isPlaying);
  }

  return {
    render,
    seek,
    start() {
      if (listening) return;
      listening = true;
      for (const target of [line, ruler]) {
        target.addEventListener('pointerdown', event => beginSeek(event, target));
        target.addEventListener('pointermove', moveSeek);
        target.addEventListener('pointerup', event => endSeek(event));
        target.addEventListener('pointercancel', event => endSeek(event, true));
        target.addEventListener('lostpointercapture', event => endSeek(event, true));
      }
      handle.addEventListener('keydown', keySeek);
      window.addEventListener('blur', () => {
        if (!drag) return;
        drag.wasPlaying = false;
        endSeek(undefined, true);
      });
      render();
    },
  };
}
