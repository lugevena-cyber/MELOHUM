type PitchEvents={
 layer:HTMLElement;canvas:HTMLElement;blank:HTMLElement;active:()=>boolean;
 begin:(event:PointerEvent,index:number,action?:string)=>void;
 select:(index:number)=>void;canvasDown:(event:PointerEvent)=>void;canvasDoubleClick:(event:MouseEvent)=>void;
 move:(event:PointerEvent)=>void;finish:(event:PointerEvent|null,cancelled?:boolean)=>void;
 add:()=>void;shortcut:(event:KeyboardEvent)=>void;
};

function eventLifetime(cleanup:()=>void) {
 const controller=new AbortController();
 window.addEventListener('pagehide',event=>{
  cleanup();
  if(!event.persisted)controller.abort();
 },{signal:controller.signal});
 return {signal:controller.signal};
}

export function bindPitchEvents(o:PitchEvents) {
 const cancel=()=>o.finish(null,true);
 const binding=eventLifetime(cancel);
 const index=(event:Event)=>{
  const node=event.target instanceof Element?event.target.closest<HTMLElement>('[data-note-index]'):null;
  return node;
 };
 window.addEventListener('blur',cancel,binding);
 o.layer.addEventListener('pointerdown',event=>{
  const handle=index(event);
  if(handle)o.begin(event,Number(handle.dataset.noteIndex),handle.dataset.editAction);
 },binding);
 o.layer.addEventListener('focusin',event=>{const handle=index(event);if(handle&&!o.active())o.select(Number(handle.dataset.noteIndex));},binding);
 o.layer.addEventListener('click',event=>{const handle=index(event);if(handle)o.select(Number(handle.dataset.noteIndex));},binding);
 o.canvas.addEventListener('pointerdown',o.canvasDown,binding);
 o.canvas.addEventListener('dblclick',o.canvasDoubleClick,binding);
 for(const target of [o.layer,o.canvas]){
  target.addEventListener('pointermove',o.move,binding);
  for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
   target.addEventListener(event,e=>o.finish(e,event!=='pointerup'),binding);
 }
 o.blank.addEventListener('click',o.add,binding);
 document.addEventListener('keydown',o.shortcut,binding);
}

export function bindScoreKeyboard(keyboard:HTMLElement,o:{
 keyDown:(event:KeyboardEvent)=>void;keyUp:(event:KeyboardEvent)=>void;release:()=>void;
 start:(event:PointerEvent)=>void;move:(event:PointerEvent)=>void;end:(event:PointerEvent)=>void;click:(event:MouseEvent)=>void;
}) {
 const binding=eventLifetime(o.release);
 document.addEventListener('keydown',o.keyDown,binding);
 document.addEventListener('keyup',o.keyUp,binding);
 window.addEventListener('blur',o.release,binding);
 keyboard.addEventListener('pointerdown',o.start,binding);
 keyboard.addEventListener('pointermove',o.move,binding);
 for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
  keyboard.addEventListener(event,o.end,binding);
 keyboard.addEventListener('click',o.click,binding);
}
