import { useLayoutEffect,useRef } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

export function mountRollSurface(inline:HTMLElement,empty:HTMLElement) {
  const container=document.createElement("div");
  container.style.display="contents";
  document.body.append(container);
  const root=createRoot(container);
  const emptyRoot=createRoot(empty);
  const host=document.createElement("section");
  host.className="arrangement-note-editor";
  function TrackDetail({visible}:{visible:boolean}) {
    const page=useRef<HTMLElement>(null);
    useLayoutEffect(()=>{
      const destination=visible?page.current:inline;
      if(destination&&host.parentElement!==destination)destination.append(host);
    },[visible]);
    return <main ref={page} className="track-detail-page roll-workspace" hidden={!visible}>
      <header className="roll-workspace-header" id="trackDetailHeader" />
    </main>;
  }
  let lastVisible:boolean|undefined,lastEmpty:boolean|undefined;
  function show(visible:boolean,hasTrack:boolean) {
    if(lastVisible===visible&&lastEmpty===!hasTrack)return;
    flushSync(()=>{
      if(lastVisible!==visible)root.render(<TrackDetail visible={visible} />);
      if(lastEmpty!==!hasTrack)emptyRoot.render(<p id="inlineRollEmpty" hidden={hasTrack}>添加音轨后即可在此编辑音符。</p>);
    });
    lastVisible=visible;
    lastEmpty=!hasTrack;
  }
  show(false,false);
  return {host,header:container.querySelector<HTMLElement>("#trackDetailHeader")!,show};
}
