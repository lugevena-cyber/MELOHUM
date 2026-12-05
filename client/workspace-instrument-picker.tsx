import { useRef,useState } from 'react';
import type { CSSProperties } from 'react';
import { openDialog } from './workspace-form-dialog';

type Instrument={id:string;name:string;icon:string;en?:string;color:string;custom?:boolean;search:string};
type Options={
  title:string;copy:string;current?:string;items:Instrument[];
  select:(id:string)=>Promise<string|undefined>;
  onClose:()=>void;
};

function InstrumentPicker({dialog,options}:{dialog:HTMLDialogElement;options:Options}) {
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible=options.items.filter(item=>words.every(word=>item.search.includes(word)));
  const current=visible.findIndex(item=>item.id===options.current);
  if(current>0)visible.unshift(...visible.splice(current,1));
  async function choose(item:Instrument) {
    if(pending.current)return;
    pending.current=true;
    setBusy(true);
    setStatus(`正在准备「${item.name}」…`);
    try{setStatus((await options.select(item.id))??'');}
    catch{setStatus('音色加载失败。可重试或选择其他音色。');}
    finally{pending.current=false;setBusy(false);}
  }
  return <>
    <button className="dialog-close" id="trackDialogCloseBtn" type="button" aria-label="关闭" onClick={()=>dialog.close()}>×</button>
    <h2 id="trackDialogTitle">{options.title}</h2>
    <p className="track-dialog-copy" id="trackDialogCopy">{options.copy}</p>
    <label className="track-instrument-search">搜索音色
      <input type="search" id="trackInstrumentSearch" placeholder="钢琴、贝斯、DX7…" autoComplete="off" autoFocus
        value={query} disabled={busy} onChange={event=>{setQuery(event.target.value);setStatus('');}} />
    </label>
    <p className="track-instrument-status" id="trackInstrumentStatus" role="status">{status||(!visible.length?'没有找到匹配的音色。':'')}</p>
    <div className="track-instrument-choices" id="trackInstrumentChoices">
      {visible.map(item=><button key={item.id} type="button" data-track-instrument={item.id} disabled={busy}
        aria-current={item.id===options.current?true:undefined} style={{'--choice-color':item.color} as CSSProperties} onClick={()=>void choose(item)}>
        <span aria-hidden="true" dangerouslySetInnerHTML={{__html:item.icon}} />
        <strong>{item.name}</strong>
        <small>{item.id===options.current?'当前音色 · ':''}{item.custom?'我的音色':item.en??''}</small>
      </button>)}
    </div>
  </>;
}

let generation=0;
export function openInstrumentPicker(dialog:HTMLDialogElement,options:Options) {
  if(!openDialog(dialog,<InstrumentPicker key={++generation} dialog={dialog} options={options}/>))return;
  const listeners=new AbortController();
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();},{signal:listeners.signal});
  dialog.addEventListener('close',()=>{listeners.abort();if(!dialog.open)options.onClose();},{once:true});
}

