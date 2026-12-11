import { workspaceLocation } from "./workspace-location";
import type {WorkspacePage} from "./workspace-routes";
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

type Mode = 'login' | 'signup' | 'reset';
type Config = { mailConfigured: boolean; socialProviders?: string[] };
type Account = { email?: string; authMethod?: string };
type Options = {
  provider: string;
  page: string;
  account?: Account;
  getConfig?: () => Promise<Config>;
  sendCode?: (email: string, mode: 'signup'|'reset') => Promise<{message:string;retryAfter:number}>;
  submit: (mode: Mode, email: string, password: string, code: string) => Promise<string|undefined>;
  logout: () => Promise<void>;
};
const passwordPattern = '(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9]{8,16}';
const providerLabels = {google:'使用 Google 登录',wechat:'微信扫码登录'};

function AuthForm({initial,options,close,cooldowns}:{
  initial: Mode; options: Options; close:()=>void; cooldowns:Map<string,number>;
}) {
  const sites = options.provider==='sites';
  const local = sites || options.provider==='local';
  const [mode,setMode] = useState(initial);
  const [email,setEmail] = useState('');
  const [sent,setSent] = useState<{email:string;mode:Mode}>();
  const [config,setConfig] = useState<Config>();
  const [configError,setConfigError] = useState(false);
  const [busy,setBusy] = useState<'code'|'submit'|null>(null);
  const [message,setMessage] = useState({text:'',success:false});
  const [now,setNow] = useState(Date.now);
  const password = useRef<HTMLInputElement>(null);
  const confirm = useRef<HTMLInputElement>(null);
  const code = useRef<HTMLInputElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const request = useRef(false);
  const draft = useRef({email:'',mode:initial});
  const account = options.account;
  const address = email.trim().toLowerCase();
  const needsCode = sites && mode!=='login';
  const hasCode = needsCode && sent?.email===address && sent?.mode===mode;
  const remaining = Math.max(0,Math.ceil(((cooldowns.get(address)??0)-now)/1000));

  useEffect(()=>{
    if(!sites || account || !options.getConfig) return;
    let active = true;
    options.getConfig().then(value=>{if(active)setConfig(value);}).catch(()=>{if(active)setConfigError(true);});
    const timer = window.setInterval(()=>setNow(Date.now()),1000);
    return ()=>{active=false;window.clearInterval(timer);};
  },[sites,account,options]);

  function switchMode(next: Mode) {
    draft.current.mode=next;
    setMode(next);
    setMessage({text:'',success:false});
    for(const field of [password,confirm,code]) if(field.current) field.current.value='';
  }

  async function send() {
    if(request.current || !options.sendCode || mode==='login' || !emailField.current?.reportValidity()) return;
    request.current=true;
    setBusy('code');
    setMessage({text:'正在发送验证码…',success:false});
    try {
      const response=await options.sendCode(address,mode);
      cooldowns.set(address,Date.now()+response.retryAfter*1000);
      setNow(Date.now());
      if(draft.current.email===address && draft.current.mode===mode){
        setSent({email:address,mode});
        setMessage({text:response.message,success:true});
      }
    } catch(error) {
      if(draft.current.email===address && draft.current.mode===mode)
        setMessage({text:(error as Error).message,success:false});
    } finally {
      request.current=false;
      setBusy(null);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if(request.current) return;
    const secret=password.current?.value??'';
    const verification=code.current?.value.trim()??'';
    let error='';
    if(sites && !new RegExp('^'+passwordPattern+'$').test(secret)) error='密码须为 8–16 位，仅限字母和数字，且两者都要包含';
    else if(secret.length<8 || !address) error='请输入有效邮箱和至少 8 位密码';
    else if(needsCode && !hasCode) error='请先向当前邮箱发送验证码';
    else if(needsCode && !/^\d{6}$/.test(verification)) error='请输入邮件中的 6 位验证码';
    else if(needsCode && secret!==confirm.current?.value) error='两次输入的本站密码不一致';
    if(error){setMessage({text:error,success:false});return;}
    request.current=true;
    setBusy('submit');
    setMessage({text:mode==='signup'?'正在创建账户…':mode==='reset'?'正在验证并重置密码…':'正在登录…',success:false});
    try {
      const result=await options.submit(mode,email.trim(),secret,verification);
      if(result){
        switchMode('login');
        setMessage({text:result,success:true});
      }
    } catch(error) {
      setMessage({text:(error as Error).message||'登录失败，请稍后重试',success:false});
    } finally {
      request.current=false;
      setBusy(null);
    }
  }

  const title=account?(sites?'我的云端工作台':'云端账户'):mode==='signup'?'创建 Uh Hum 嗯哼编曲 账户':mode==='reset'?'找回 Uh Hum 嗯哼编曲 密码':sites?'邮箱登录 Uh Hum 嗯哼编曲':'登录 Uh Hum 嗯哼编曲';
  const accountName=account?.email || (account?.authMethod==='wechat'?'微信账户':'云端账户');
  const description=account?`已登录 ${accountName}，${sites?'作品、草稿、音色和录音将保存到你的云端账户':local?'数据保存在云端数据库':'作品与音色会同步到该账户'}。`:
    mode==='signup'?(sites?'邮箱就是你的账号。验证邮箱后，设置一份专用于 Uh Hum 嗯哼编曲 的密码。':'注册后，你的作品、编曲与自定义音色会保存在云端。'):
    mode==='reset'?'验证注册邮箱后设置新密码，原有作品和素材会保留。':
    sites?'使用注册邮箱和 Uh Hum 嗯哼编曲 网站密码，继续你的云端创作。':'登录后，作品、编曲和自定义音色会同步到你的云端账户。';
  const submitLabel=mode==='signup'?(sites?'验证邮箱并注册':local?'创建云端账户':'创建账户'):mode==='reset'?'验证并重置密码':local&&!sites?'登录云端账户':'登录并同步';
  const social=Object.entries(providerLabels).filter(([id])=>config?.socialProviders?.includes(id));
  return <>
    <button className="dialog-close" type="button" aria-label="关闭" onClick={close}>×</button>
    <p className="eyebrow"><span>{local?'CLOUD WORKSPACE':'CLOUD SYNC'}</span> / YOUR ACCOUNT</p>
    <h2 id="authTitle">{title}</h2>
    <p className="auth-copy">{description}</p>
    {account?<button type="button" className="text-button auth-logout" onClick={()=>void options.logout()}>退出当前账户</button>:<>
      <div className="auth-tabs">
        <button className={mode==='login'?'active':undefined} type="button" data-auth-mode="login" disabled={busy==='submit'} onClick={()=>switchMode('login')}>登录</button>
        <button className={mode==='signup'?'active':undefined} type="button" data-auth-mode="signup" disabled={busy==='submit'} onClick={()=>switchMode('signup')}>创建账户</button>
      </div>
      {sites&&<a id="chatgptLoginLink" className="outline-action" href="/signin-with-chatgpt?return_to=%2F" target="_top">也可使用 ChatGPT 登录</a>}
      {!!social.length&&<div className="auth-social">
        {social.map(([id,label])=><a className="outline-action" key={id} data-social-provider={id} href={`/api/auth/${id}/start?page=${encodeURIComponent(options.page)}`} target="_top">{label}</a>)}
        <small>首次授权自动创建账户，无需填写本站验证码。</small>
      </div>}
      {sites&&(configError||config?.mailConfigured===false)&&<p className="auth-service-status" role="status">{configError?'暂时无法连接账户服务，请稍后重试。':'邮箱验证码服务尚未开通，请使用已启用的登录方式。'}</p>}
      <form id="authForm" onSubmit={submit}>
        <label><span>邮箱</span><input ref={emailField} id="authEmailInput" type="email" maxLength={254} autoComplete="email" placeholder="you@example.com" required disabled={busy==='submit'} value={email} onChange={event=>{
          const value=event.target.value;
          draft.current.email=value.trim().toLowerCase();
          if(needsCode && draft.current.email!==sent?.email){
            for(const field of [password,confirm,code]) if(field.current) field.current.value='';
          }
          setEmail(value);
        }} /></label>
        {needsCode&&<div>
          <p className="auth-hint">{hasCode?'验证码已发送，10 分钟内有效。请填写验证码并设置本站密码。':'先输入邮箱并获取验证码，再设置本站密码。'}</p>
          <button id="authSendCodeBtn" type="button" className="outline-action" disabled={!!busy||!config?.mailConfigured||remaining>0} onClick={()=>void send()}>{remaining?`${remaining} 秒后可重发`:hasCode?'重新发送验证码':'发送验证码'}</button>
          {hasCode&&<label><span>邮箱验证码</span><input ref={code} id="authCodeInput" required disabled={busy==='submit'} type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" placeholder="邮件中的 6 位数字" /></label>}
        </div>}
        {(!needsCode||hasCode)&&<label>
          <span>{mode==='reset'?'新的 Uh Hum 嗯哼编曲 网站密码':'Uh Hum 嗯哼编曲 网站密码'}</span>
          <input ref={password} id="authPasswordInput" required disabled={busy==='submit'} type="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={8} maxLength={sites?16:undefined} pattern={sites?passwordPattern:undefined} placeholder={sites?'8–16 位字母和数字':'至少 8 位字符'} />
          {sites&&<small className="auth-hint">仅限字母和数字，且两者都要包含。这是本站密码，与邮箱本身的密码无关。</small>}
        </label>}
        {hasCode&&<label><span>确认本站密码</span><input ref={confirm} id="authConfirmInput" required disabled={busy==='submit'} type="password" autoComplete="new-password" minLength={8} maxLength={16} placeholder="再次输入相同密码" /></label>}
        {sites&&mode==='login'&&<button id="authForgotBtn" type="button" className="text-button" disabled={busy==='submit'} onClick={()=>switchMode('reset')}>忘记密码？</button>}
        <p className={message.success?'auth-message success':'auth-message'} role="status">{message.text}</p>
        <div className="dialog-actions">
          <button className="outline-action" type="button" onClick={close}>稍后</button>
          <button className="solid-action" type="submit" id="authSubmitBtn" disabled={!!busy||(needsCode&&!hasCode)}>{submitLabel}</button>
        </div>
      </form>
    </>}
  </>;
}

export function mountAuthDialog(dialog: HTMLDialogElement, host: HTMLElement) {
  const root = createRoot(host);
  const cooldowns = new Map<string,number>();
  let revision = 0;
  let opener:HTMLElement|null=null, openedOn:WorkspacePage;
  const close = ()=>{
    if(dialog.open)dialog.close();
  };
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    root.render(null);
    if(workspaceLocation.getState()===openedOn&&opener?.isConnected)opener.focus({preventScroll:true});
    opener=null;
  });
  workspaceLocation.subscribe((page,previous)=>{if(page!==previous)close();});
  dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
  return {
    open(initial: Mode, options: Options) {
      if(dialog.open)return;
      openedOn=workspaceLocation.getState();
      opener=document.activeElement instanceof HTMLElement?document.activeElement:null;
      dialog.classList.toggle('account-mode',Boolean(options.account));
      flushSync(()=>root.render(<AuthForm key={++revision} initial={initial} options={options} close={close} cooldowns={cooldowns}/>));
      dialog.showModal();
    },
    close,
  };
}

