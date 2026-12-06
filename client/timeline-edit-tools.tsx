import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { useState } from 'react';

type Actions={scissors:()=>void;remove:()=>void;undo:(forward:boolean)=>void};
type State={scissors:boolean;canDelete:boolean;canUndo:boolean;canRedo:boolean};
export function mountTimelineEditTools(host:HTMLElement,actions:Actions) {
 const root=createRoot(host);
 return (state:State)=>flushSync(()=>root.render(<>
  <button id="timelineScissors" type="button" aria-pressed={state.scissors} onClick={actions.scissors}>✂ 剪刀</button>
  <button id="timelineDeleteRegion" type="button" disabled={!state.canDelete} onClick={actions.remove}>删除片段</button>
  <button id="trackLayoutUndo" type="button" disabled={!state.canUndo} onClick={()=>actions.undo(false)}>↶ 撤销音轨操作</button>
  <button id="trackLayoutRedo" type="button" disabled={!state.canRedo} onClick={()=>actions.undo(true)}>↷ 重做</button>
 </>));
}
export function mountRepeatMenu(host:HTMLElement,repeat:(count:number)=>void) {
 const root=createRoot(host);
 function RepeatForm() {
  const [count,setCount]=useState('1');
  return <form id="trackRegionRepeatForm" onSubmit={e=>{e.preventDefault();repeat(Number(count));}}>
   <label>重复次数 <input id="trackRegionRepeatCount" type="number" min="1" max="32" step="1" value={count} required onChange={e=>setCount(e.target.value)}/></label>
   <button className="outline-action" type="submit">向后重复片段</button>
  </form>;
 }
 let revision=0;
 return ()=>flushSync(()=>root.render(<RepeatForm key={++revision}/>));
}

