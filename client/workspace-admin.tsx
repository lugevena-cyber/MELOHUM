import { Fragment, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

const features={chat:'音乐问答',song:'全曲编排',track:'单轨创作',transcription:'音频转录',score:'乐谱识别'};
const formatNumber=new Intl.NumberFormat('zh-CN');
const formatDate=new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'});
type Overview={documents:{kind:string;count:number}[];emailAccounts:number;services:{ai:boolean;transcription:boolean;social:string[]}};
type Usage={today:string;rows:{day:string;feature:string;requests:number;failures:number;input_tokens:number;output_tokens:number;token_reports:number}[]};
type Posts={announcements:{id:number;title:string;body:string;published_at:number;withdrawn_at:number|null}[]};

async function query<T>(path:string,options?:RequestInit):Promise<T> {
  const response=await fetch('/api/admin/'+path,{cache:'no-store',...options});
  const data=await response.json().catch(()=>null);
  if(!response.ok || !data)throw new Error(data?.error||(response.status===401?'请先登录':'暂时无法读取，请稍后重试'));
  return data;
}

function useResource<T>(path:string) {
  const [value,setValue]=useState<T>();
  const [status,setStatus]=useState('正在读取…');
  useEffect(()=>{
    const abort=new AbortController();
    query<T>(path,{signal:abort.signal}).then(result=>{
      if(abort.signal.aborted)return;
      setValue(result);
      setStatus('');
    }).catch((error:Error)=>{if(!abort.signal.aborted)setStatus(error.message);});
    return ()=>abort.abort();
  },[path]);
  return {value,status,setValue,setStatus};
}

function OverviewPanel() {
  const {value,status}=useResource<Overview>('overview');
  const counts=Object.fromEntries(value?.documents.map(row=>[row.kind,row.count])??[]);
  const configured=(value:boolean)=>value?'已配置':'待配置';
  const rows=value?[
    ['邮箱注册账户',value.emailAccounts],['已保存作品',counts.projects??0],['已保存音色',counts.patches??0],['已保存素材',counts.materials??0],
    ['AI 服务',configured(value.services.ai)],['音频转录',configured(value.services.transcription)],
    ['Google 登录',configured(value.services.social.includes('google'))],['微信登录',configured(value.services.social.includes('wechat'))],
  ]:[];
  return <section>
    <h3>站点概览</h3><p role="status">{status}</p>
    <dl className="admin-metrics">{rows.map(([label,count])=><div key={label}><dt>{label}</dt><dd>{typeof count==='number'?formatNumber.format(count):count}</dd></div>)}</dl>
    <a href="/ai-settings.html">AI 服务设置</a>
  </section>;
}

function UsagePanel() {
  const {value,status}=useResource<Usage>('usage');
  const [range,setRange]=useState('7');
  const rows=value?.rows.filter(row=>range==='7'||row.day===value.today)??[];
  return <section>
    <h3>API 用量</h3>
    <label>统计范围 <select value={range} onChange={event=>setRange(event.target.value)}><option value="7">最近 7 天</option><option value="1">今天</option></select></label>
    <p role="status">{status}</p>
    {value&&<div className="admin-table-wrap"><table>
      <thead><tr>{['功能','请求','失败','输入 Token','输出 Token'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{Object.entries(features).map(([feature,label])=>{
        const matching=rows.filter(row=>row.feature===feature);
        const sum=(key:'requests'|'failures'|'input_tokens'|'output_tokens'|'token_reports')=>matching.reduce((total,row)=>total+row[key],0);
        const tokens=sum('token_reports')>0;
        return <tr key={feature}><th scope="row">{label}</th>
          {[sum('requests'),sum('failures'),tokens?sum('input_tokens'):null,tokens?sum('output_tokens'):null].map((count,index)=>
            <td key={index}>{count===null?'—':formatNumber.format(count)}</td>)}
        </tr>;
      })}</tbody>
    </table></div>}
    <p className="admin-note">按 UTC 日期统计。Token 仅汇总模型返回的用量，统计从此功能上线后开始。</p>
  </section>;
}

function AnnouncementPanel({refreshUnread}:{refreshUnread:()=>void}) {
  const {value,status,setValue,setStatus}=useResource<Posts>('announcements');
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  async function change(waiting:string,complete:string,operation:()=>Promise<unknown>) {
    if(pending.current)return;
    pending.current=true;
    setBusy(true);
    setStatus(waiting);
    try {
      await operation();
      refreshUnread();
      setStatus(complete);
      try{setValue(await query<Posts>('announcements'));}
      catch{setStatus(complete+'，重新打开管理台可刷新列表。');}
    } catch(error) {setStatus((error as Error).message);}
    finally{pending.current=false;setBusy(false);}
  }
  function publish(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=event.currentTarget;
    const data=new FormData(form);
    void change('正在发布…','公告已发布',async()=>{
      await query('announcements',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:data.get('title'),body:data.get('body')})});
      form.reset();
    });
  }
  function withdraw(id:number) {
    if(pending.current||!window.confirm('撤回这条公告？撤回后用户将无法在站内信查看。'))return;
    void change('正在撤回…','公告已撤回',()=>query('announcements/'+id,{method:'DELETE'}));
  }
  return <section>
    <h3>站点公告</h3>
    <form onSubmit={publish}><label>标题 <input name="title" required maxLength={100}/></label>
      <label>正文 <textarea name="body" required maxLength={4000} rows={4}/></label>
      <button className="solid-action" type="submit" disabled={busy}>发布到站内信</button>
    </form>
    <p role="status">{status}</p>
    <div className="announcement-list">
      {value?.announcements.length===0&&<p>暂无公告</p>}
      {value?.announcements.map(post=><details key={post.id}>
        <summary><strong>{post.title}</strong><time dateTime={new Date(post.published_at).toISOString()}>{formatDate.format(post.published_at)}</time>
          {post.withdrawn_at&&<small>已撤回</small>}</summary>
        <p>{post.body}</p>
        {!post.withdrawn_at&&<button type="button" disabled={busy} onClick={()=>withdraw(post.id)}>撤回</button>}
      </details>)}
    </div>
  </section>;
}

export function mountAdmin(dialog:HTMLDialogElement,launcher:HTMLElement,refreshUnread:()=>void) {
  const root=createRoot(dialog);
  let revision=0;
  function open(){
    if(dialog.open)return;
    flushSync(()=>root.render(<Fragment key={++revision}>
      <header><h2 id="adminOverviewTitle">Melohum 管理台</h2><form method="dialog"><button type="submit" autoFocus>关闭</button></form></header>
      <OverviewPanel/><UsagePanel/><AnnouncementPanel refreshUnread={refreshUnread}/>
    </Fragment>));
    dialog.showModal();
  }
  dialog.addEventListener('close',()=>{if(!dialog.open)root.render(null);});
  const trigger=createRoot(launcher);
  function setVisible(visible:boolean){
    flushSync(()=>trigger.render(<button className="outline-action" id="adminOpenBtn" type="button" hidden={!visible} onClick={open}>管理台</button>));
    if(!visible&&dialog.open)dialog.close();
  }
  setVisible(false);
  return {setVisible};
}

