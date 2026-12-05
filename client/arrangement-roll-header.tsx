import { createRoot } from 'react-dom/client';

type Actions = {back: () => void; togglePlay: () => void; stop: () => void; smooth: () => void};
type State = {title: string; canSmooth: boolean};

export function createArrangementRollHeader(header: HTMLElement, actions: Actions) {
  const root = createRoot(header);
  let pendingFocus = false;
  function connectBack(button: HTMLButtonElement | null) {
    if (button && pendingFocus) {
      pendingFocus = false;
      button.focus();
    }
  }
  return {
    render({title, canSmooth}: State) {
      root.render(<>
        <button type="button" data-roll-back ref={connectBack} onClick={actions.back}>返回编曲台</button>
        <h1>{title}</h1>
        <button type="button" onClick={actions.togglePlay}>播放编曲</button>
        <button type="button" onClick={actions.stop}>停止</button>
        <button type="button" data-midi-connect="">连接 MIDI 键盘</button>
        <button type="button" hidden={!canSmooth} onClick={actions.smooth}>让当前音符更连贯</button>
      </>);
    },
    focusBack() {
      const button = header.querySelector<HTMLButtonElement>('[data-roll-back]');
      if (button) button.focus();
      else pendingFocus = true;
    },
  };
}
