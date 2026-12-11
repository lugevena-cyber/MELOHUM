import { WorkspaceButton } from "./workspace-command";
import { flushSync } from "react-dom";
import { MidiConnectButton } from "./workspace-controls";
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
        <MidiConnectButton />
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

type TrackChoice = {id:string; name:string};
export function createInlineRollControls(host:HTMLElement, select:(id:string)=>void, open:(id:string)=>void) {
  const root=createRoot(host);
  let previous='';
  return (tracks:TrackChoice[], current:string|undefined, locked:boolean)=>{
    const signature=JSON.stringify([tracks,current,locked]);
    if(signature===previous)return;
    previous=signature;
    flushSync(()=>root.render(<>
      <label>音轨 <select id="inlineRollTrack" aria-label="钢琴卷帘音轨" disabled={!current||locked}
        value={current??""} onChange={event=>select(event.currentTarget.value)}>
        {tracks.map(track=><option key={track.id} value={track.id}>{track.name}</option>)}
      </select></label>
      <WorkspaceButton className="outline-action" id="inlineRollExpand" type="button" disabled={!current||locked}
        onClick={()=>{if(current)open(current);}}>全屏编辑</WorkspaceButton>
    </>));
  };
}

export function mountAudioTrackSummary(host:HTMLElement, load?:()=>void) {
  const root=createRoot(host);
  flushSync(()=>root.render(<>
    <h3>{load?"Night Pocket 成品音轨":"原声音轨"}</h3>
    <p>{load?"载入原始曲谱后，可在钢琴帘编辑本轨音高、音阶和节奏。":
      "这是录音波形。请在原曲声部钢琴帘校正候选音符，再将候选加入采样演奏轨。"}</p>
    {load&&<button type="button" className="solid-action" onClick={load}>载入可编辑音符</button>}
  </>));
  return ()=>root.unmount();
}
