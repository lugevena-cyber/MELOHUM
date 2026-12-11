import { useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

type Field = {name:string; label:ReactNode; value:string; maxLength?:number; placeholder?:string; memo?:boolean};
type FormOptions = {
  eyebrow?: readonly [string,string];
  title:string;
  openStyle?:'header';
  formId?:string;
  onClose?:()=>void;
  summary?:string;
  fields:Field[];
  submitLabel:string;
  submit:(data:FormData)=>void|Promise<void>;
};
type ConfirmOptions = {title:string;copy:string;confirm:()=>void|Promise<void>;cancel:()=>void};

function Editor({options,close,titleId}:{options:FormOptions;close:()=>void;titleId:string}) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const pending=useRef(false);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(pending.current)return;
    const data=new FormData(event.currentTarget);
    const first=data.get(options.fields[0].name);
    if(typeof first!=='string' || !first.trim()) {
      event.currentTarget.querySelector('input')?.focus();
      return;
    }
    pending.current=true;
    setError('');
    setBusy(true);
    try { await options.submit(data); }
    catch(error) { setError((error as Error).message||'操作失败，请重试'); }
    finally { pending.current=false;setBusy(false); }
  }
  return <>
    {options.openStyle==='header'?<header><h2 id={titleId}>{options.title}</h2><button type="button" onClick={close} disabled={busy}>取消</button></header>:<>
      <button className="dialog-close" type="button" aria-label="关闭" onClick={close} disabled={busy}>×</button>
      {options.eyebrow&&<p className="eyebrow"><span>{options.eyebrow[0]}</span> / {options.eyebrow[1]}</p>}
      <h2 id={titleId}>{options.title}</h2>
    </>}
    <form id={options.formId} onSubmit={submit}>
      {options.fields.map(({name,label,value,maxLength,placeholder,memo})=><label key={name}>
        <span>{label}</span>
        {memo?<textarea name={name} id={name} maxLength={maxLength} placeholder={placeholder} defaultValue={value}/>:
          <input name={name} id={name} type="text" maxLength={maxLength} placeholder={placeholder} defaultValue={value} required autoFocus />}
      </label>)}
      {options.summary&&<div className="project-form-summary">{options.summary}</div>}
      <output role="status">{error}</output>
      <div className="dialog-actions">
        {options.openStyle!=='header'&&<button className="outline-action" type="button" onClick={close} disabled={busy}>取消</button>}
        <button className="solid-action" type="submit" disabled={busy}>{options.submitLabel}</button>
      </div>
    </form>
  </>;
}

function Confirm({options,close}:{options:ConfirmOptions;close:()=>void}) {
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  async function confirm() {
    if(pending.current)return;
    pending.current=true;
    setBusy(true);
    try { await options.confirm(); }
    finally { pending.current=false;setBusy(false); }
  }
  return <>
    <span className="delete-icon" aria-hidden="true">×</span>
    <p className="eyebrow"><span>REMOVE PROJECT</span> / PLEASE CONFIRM</p>
    <h2 id="reactConfirmTitle">{options.title}</h2>
    <p>{options.copy}</p>
    <div className="dialog-actions">
      <button className="outline-action" type="button" onClick={close}>保留作品</button>
      <button className="danger-action" id="deleteConfirmBtn" type="button" disabled={busy} onClick={()=>void confirm()}>确认移除</button>
    </div>
  </>;
}

const roots=new WeakMap<HTMLDialogElement,ReturnType<typeof createRoot>>();
let revision=0;
export function openDialog(dialog:HTMLDialogElement,content:ReactNode) {
  if(dialog.open)return false;
  let root=roots.get(dialog);
  if(!root) {
    const mounted=createRoot(dialog);
    roots.set(dialog,mounted);
    dialog.addEventListener('close',()=>{if(!dialog.open)mounted.render(null);});
    root=mounted;
  }
  flushSync(()=>root!.render(content));
  dialog.showModal();
  return true;
}

export function openEditor(dialog:HTMLDialogElement,options:FormOptions) {
  const close=()=>dialog.close();
  const titleId=dialog.id+"Heading";
  if(!openDialog(dialog,<Editor key={++revision} options={options} close={close} titleId={titleId}/>))return;
  dialog.setAttribute('aria-labelledby',titleId);
  dialog.querySelector('input')?.select();
  if(options.onClose)dialog.addEventListener('close',options.onClose,{once:true});
  dialog.addEventListener('click',function dismiss(event){
    if(event.target===dialog && !dialog.querySelector('button[type="submit"]:disabled'))close();
  },{signal:whileOpen(dialog)});
}

function whileOpen(dialog:HTMLDialogElement) {
  const attachment=new AbortController();
  dialog.addEventListener('close',()=>attachment.abort(),{once:true});
  return attachment.signal;
}

export function openConfirmation(dialog:HTMLDialogElement,options:ConfirmOptions) {
  const close=()=>dialog.close();
  if(!openDialog(dialog,<Confirm key={++revision} options={options} close={close}/>))return;
  const signal=whileOpen(dialog);
  dialog.addEventListener('click',event=>{if(event.target===dialog)close();},{signal});
  dialog.addEventListener('close',()=>{if(!dialog.open)options.cancel();},{once:true});
}

