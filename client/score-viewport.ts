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

export function bindScoreFilePicker(button:HTMLElement,input:HTMLInputElement,importFile:(file:File)=>void) {
  button.addEventListener('click',()=>input.click());
  input.addEventListener('change',()=>{
    const file=input.files?.[0];
    input.value='';
    if(file)importFile(file);
  });
}

export function bindScorePan(panel:HTMLElement,button?:HTMLButtonElement) {
  let drag:{id:number;x:number;y:number;left:number;top:number}|undefined;
  button?.addEventListener('click',()=>{
    const active=panel.toggleAttribute('data-score-pan');
    button.setAttribute('aria-pressed',String(active));
  });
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

