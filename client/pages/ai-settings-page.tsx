import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

type Access = { kind: 'checking' | 'signin' | 'error'; message: string } |
  { kind: 'allowed'; url: string; model: string; hasKey: boolean };
type Result = {url?: unknown; model?: unknown; hasKey?: unknown; encryptionReady?: unknown; error?: unknown};
const path='/api/admin/ai-config';

async function readResult(response: Response): Promise<Result> {
  let result: unknown;
  try { result=await response.json(); }
  catch { throw new Error('服务器返回了无法识别的响应'); }
  const data=result && typeof result==='object'?result as Result:{};
  if(!response.ok)throw new Error(typeof data.error==='string'&&data.error?data.error:'请求失败，请稍后重试');
  return data;
}

export function AiSettingsPage() {
  const [access,setAccess]=useState<Access>({kind:'checking',message:'正在验证所有者权限…'});
  const [status,setStatus]=useState<{text:string;error:boolean}>({text:'',error:false});
  const [busy,setBusy]=useState(false);
  const saveRequest=useRef<AbortController|null>(null);
  const keyInput=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    const request=new AbortController();
    async function initialize() {
      try{
        const response=await fetch(path,{credentials:'same-origin',cache:'no-store',signal:request.signal});
        if(response.status===401){setAccess({kind:'signin',message:'请先登录 Uh Hum 嗯哼编曲 账户，再回到此页。'});return;}
        if(response.status===403){setAccess({kind:'error',message:'当前账户不是站点所有者，无法管理 AI 服务设置。'});return;}
        const data=await readResult(response);
        if(data.encryptionReady!==true){setAccess({kind:'error',message:'站点加密配置尚未就绪，请稍后重试。'});return;}
        if(typeof data.url!=='string'||typeof data.model!=='string')throw new Error('服务器返回的配置不完整');
        setAccess({kind:'allowed',url:data.url,model:data.model,hasKey:data.hasKey===true});
      }catch(error){
        if(!request.signal.aborted)setAccess({kind:'error',message:error instanceof Error?error.message:'无法读取设置，请稍后重试。'});
      }
    }
    void initialize();
    return ()=>{request.abort();saveRequest.current?.abort();};
  },[]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(access.kind!=='allowed'||saveRequest.current)return;
    const form=new FormData(event.currentTarget);
    const payload={url:String(form.get('endpoint')??'').trim(),model:String(form.get('model')??'').trim(),key:String(form.get('proxyKey')??'')};
    const request=new AbortController();
    saveRequest.current=request;
    setStatus({text:'',error:false});
    setBusy(true);
    try{
      await readResult(await fetch(path,{method:'PUT',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:request.signal}));
      if(keyInput.current)keyInput.current.value='';
      setAccess({...access,hasKey:true});
      setStatus({text:'配置已加密保存，可以返回编曲台测试 AI 生成。',error:false});
    }catch(error){
      if(!request.signal.aborted)setStatus({text:error instanceof Error?error.message:'保存失败，请稍后重试。',error:true});
    }finally{
      if(saveRequest.current===request)saveRequest.current=null;
      if(!request.signal.aborted)setBusy(false);
    }
  }

  return <main className="settings-shell">
    <a className="back-link" href="/?page=arrangement">← 返回 Uh Hum 嗯哼编曲</a>
    <section className="settings-card">
      <p className="eyebrow">OWNER SETTINGS / AI</p>
      <h1>AI 服务设置</h1>
      <p className="intro">配置 Uh Hum 嗯哼编曲 编曲助手使用的模型代理。只有站点所有者登录后才能查看和保存。</p>
      {access.kind==='allowed'?
        <form id="settingsForm" onSubmit={save}>
          <label htmlFor="endpoint">代理接口地址</label>
          <input id="endpoint" name="endpoint" type="url" required autoComplete="url" spellCheck={false} defaultValue={access.url} />
          <label htmlFor="model">模型名称</label>
          <input id="model" name="model" type="text" required maxLength={80} autoComplete="off" spellCheck={false} defaultValue={access.model} />
          <label htmlFor="proxyKey">代理密钥 <span id="keyState">{access.hasKey?'（已保存；留空保持不变）':'（尚未设置）'}</span></label>
          <input ref={keyInput} id="proxyKey" name="proxyKey" type="password" minLength={24} maxLength={512} required={!access.hasKey}
            autoComplete="new-password" spellCheck={false} placeholder="首次设置时填写 MELOHUM_PROXY_TOKEN" />
          <p className="field-help">首次配置必填；保存后不会回显。之后留空即可保留现有密钥。</p>
          <button id="saveButton" type="submit" disabled={busy}>保存 AI 配置</button>
          <p id="saveState" className={`save-state${status.error?' error':''}`} role="status" aria-live="polite">{status.text}</p>
        </form>:
        <div id="accessState" className={`notice${access.kind==='error'?' error':''}`} role="status" aria-live="polite">
          {access.message}{access.kind==='signin'&&<><br /><a href="/?page=arrangement" className="back-link">打开 Uh Hum 嗯哼编曲 登录</a></>}
        </div>}
      <aside className="security-note">
        <strong>密钥保护</strong>
        <p>密钥通过 HTTPS 发送到 Uh Hum 嗯哼编曲 后端，在服务器端使用独立加密密钥进行 AES-GCM 加密后保存；不会写入网页代码、浏览器存储或日志，也不会从页面读回。</p>
        <p>此页保存的是 Uh Hum 嗯哼编曲 的 AI 运行配置，不会直接修改 Cloudflare Workers 的环境变量。</p>
      </aside>
    </section>
  </main>;
}
