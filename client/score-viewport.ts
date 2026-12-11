import { createStore } from 'zustand/vanilla';

const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));
export function createScoreViewport() {
  const store=createStore(()=>({page:1,zoom:1,notationZoom:1}));
  return {
    store,
    get page(){return store.getState().page;},
    get zoom(){return store.getState().zoom;},
    get notationZoom(){return store.getState().notationZoom;},
    resetSource(){store.setState({page:1,zoom:1});},
    resetNotation(){store.setState({notationZoom:1});},
    turn(delta:number,pages:number){store.setState(({page})=>({page:clamp(page+delta,1,pages)}));},
    magnify(delta:number){store.setState(({zoom})=>({zoom:delta?clamp(zoom+delta,.5,3):1}));},
    magnifyNotation(delta:number){store.setState(({notationZoom})=>({notationZoom:delta?clamp(notationZoom+delta,.5,3):1}));},
  };
}

export function bindScorePan(panel:HTMLElement) {
  let drag:{id:number;x:number;y:number;left:number;top:number}|undefined;
  panel.addEventListener('pointerdown',event=>{
    if(!panel.hasAttribute('data-score-pan')||event.button!==0||drag)return;
    const rect=panel.getBoundingClientRect();
    if(event.clientX>=rect.left+panel.clientWidth||event.clientY>=rect.top+panel.clientHeight||
       (event.target instanceof Element&&event.target.closest('button,input,a,select')))return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:panel.scrollLeft,top:panel.scrollTop};
    panel.setPointerCapture(event.pointerId);
    panel.setAttribute('data-score-dragging','');
    event.preventDefault();
  });
  panel.addEventListener('pointermove',event=>{
    if(drag?.id===event.pointerId)panel.scrollTo(drag.left+drag.x-event.clientX,drag.top+drag.y-event.clientY);
  });
  panel.addEventListener('lostpointercapture',event=>{
    if(drag?.id!==event.pointerId)return;
    drag=undefined;
    panel.removeAttribute('data-score-dragging');
  });
}


export function keepScoreCenter(panel:HTMLElement,scale:number){
  const {scrollLeft,scrollTop,clientWidth,clientHeight}=panel;
  const left=scale?(scrollLeft+clientWidth/2)*scale-clientWidth/2:0;
  const top=scale?(scrollTop+clientHeight/2)*scale-clientHeight/2:0;
  return ()=>panel.scrollTo(left,top);
}

export function followScoreCursor(panel:HTMLElement,indicator?:HTMLElement|null){
  if(!indicator)return;
  const cursor=indicator.getBoundingClientRect(),viewport=panel.getBoundingClientRect();
  const offset=cursor.top-viewport.top;
  if(offset>panel.clientHeight-80)panel.scrollTop+=offset-30;
  else if(offset<0)panel.scrollTop+=offset-18;
}
