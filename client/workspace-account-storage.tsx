import { createRoot } from 'react-dom/client';
import { createStore, useStore } from 'zustand';
type State={enabled:boolean;online:boolean;busy:boolean;importing:boolean;dirty:boolean;error:string;lastSaved:number};
type Actions={save:()=>void;importGuest:()=>void;backup:()=>void};

export function mountAccountStorage(host:HTMLElement,actions:Actions) {
  const store=createStore<State>(()=>({enabled:false,online:false,busy:false,importing:false,dirty:false,error:'',lastSaved:0}));
  function AccountStorage() {
    const state=useStore(store);
    if(!state.enabled)return null;
    const status=!state.online?'云端账户 · 登录后保存作品、草稿、音色与录音':
      state.error?`尚未同步：${state.error}`:
      state.busy?'正在保存到云端数据库…':
      state.dirty?'有新修改，正在等待保存…':
      state.lastSaved?`云端数据库已保存 · ${new Date(state.lastSaved).toLocaleTimeString('zh-CN')}`:
      '已登录云端数据库账户';
    return <section className="backend-account-panel" aria-label="用户数据存储">
      <output id="backendDataStatus" aria-live="polite">{status}</output>
      <div>
        <button type="button" id="backendSyncBtn" disabled={!state.online||state.busy} onClick={actions.save}>立即保存修改</button>
        <button type="button" id="backendImportGuestBtn" disabled={!state.online||state.busy||state.importing} onClick={actions.importGuest}>导入本机访客数据</button>
        <button type="button" id="backendRecoveryBtn" onClick={actions.backup}>备份当前编辑数据</button>
      </div>
    </section>;
  }
  createRoot(host).render(<AccountStorage/>);
  return store.setState;
}

