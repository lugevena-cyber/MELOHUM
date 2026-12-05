import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createStore, useStore } from 'zustand';

type Post = { id: number; title: string; body: string; published_at: number; unread: boolean };
type InboxState = { account: string | null; generation: number; unread: number };
const dateFormat = new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'});

async function request<T>(path: string, method = 'GET'): Promise<T> {
  const response = await fetch(path,{method,cache:'no-store'});
  const data = await response.json().catch(()=>null);
  if(!response.ok || !data) throw new Error(data?.error || (response.status===401?'请先登录':'暂时无法读取，请稍后重试'));
  return data;
}

export function mountInbox(dialog: HTMLDialogElement, button: HTMLButtonElement) {
  const store = createStore<InboxState>(()=>({account:null,generation:0,unread:0}));
  let unreadRequest = 0;
  async function refreshUnread() {
    if(!store.getState().account || document.hidden) return;
    const sequence = ++unreadRequest;
    try {
      const {unread} = await request<{unread:number}>('/api/announcements/unread');
      if(sequence===unreadRequest) store.setState({unread});
    } catch { /* Keep the last observed count. */ }
  }
  const badge = button.querySelector<HTMLElement>('#inboxUnread')!;
  store.subscribe(({unread})=>{
    badge.hidden = !unread;
    badge.textContent = unread>99?'99+':String(unread);
    button.setAttribute('aria-label',unread?`站内信，${unread} 条未读`:'站内信');
  });

  function Inbox() {
    const {account,generation} = useStore(store);
    const [open,setOpen] = useState(false);
    const [posts,setPosts] = useState<Post[]|null>(null);
    const [status,setStatus] = useState('');
    const pendingReads = useRef(new Set<number>());
    const pendingDeletes = useRef(new Set<number>());
    const [deleting,setDeleting] = useState<ReadonlySet<number>>(new Set());
    const list = useRef<HTMLDivElement>(null);
    const close = useRef<HTMLButtonElement>(null);
    useEffect(()=>{
      const show = ()=>{ if(!dialog.open && store.getState().account){dialog.showModal();setOpen(true);} };
      const onClose = ()=>setOpen(false);
      button.addEventListener('click',show);
      dialog.addEventListener('close',onClose);
      return ()=>{button.removeEventListener('click',show);dialog.removeEventListener('close',onClose);};
    },[]);
    useEffect(()=>{
      setPosts(null);
      setStatus(open&&account?'正在读取…':'');
      if(!open || !account) return;
      let discard = false;
      request<{announcements:Post[]}>('/api/announcements').then(data=>{
        if(discard || store.getState().generation!==generation || !dialog.open) return;
        setPosts(data.announcements);
        setStatus('');
        void refreshUnread();
      }).catch((error:Error)=>{
        if(!discard && store.getState().generation===generation && dialog.open) setStatus(error.message);
      });
      return ()=>{discard=true;};
    },[open,account,generation]);
    const current = ()=>store.getState().generation===generation && dialog.open;
    async function mark(post: Post) {
      if(!post.unread || !current() || pendingReads.current.has(post.id) || pendingDeletes.current.has(post.id)) return;
      pendingReads.current.add(post.id);
      try {
        await request(`/api/announcements/${encodeURIComponent(post.id)}/read`,'POST');
        if(current()) setPosts(items=>items?.map(item=>item.id===post.id?{...item,unread:false}:item)??null);
        if(store.getState().generation===generation) void refreshUnread();
      } catch {
        if(current()) setStatus('暂时无法标记已读，重新展开可重试。');
      } finally { pendingReads.current.delete(post.id); }
    }
    async function remove(post: Post) {
      if(!current() || pendingDeletes.current.has(post.id) || !window.confirm('从你的站内信删除这条消息？')) return;
      pendingDeletes.current.add(post.id);
      setDeleting(new Set(pendingDeletes.current));
      setStatus('正在删除…');
      try {
        await request(`/api/announcements/${encodeURIComponent(post.id)}`,'DELETE');
        if(store.getState().generation===generation) void refreshUnread();
        if(!current()) return;
        const buttons = Array.from(list.current?.querySelectorAll<HTMLButtonElement>('article > button')??[]);
        const index = posts?.findIndex(item=>item.id===post.id)??-1;
        (buttons[index+1]||buttons[index-1]||close.current)?.focus();
        setPosts(items=>items?.filter(item=>item.id!==post.id)??null);
        setStatus('已删除');
      } catch(error) {
        if(current()) setStatus((error as Error).message);
      } finally {
        pendingDeletes.current.delete(post.id);
        setDeleting(new Set(pendingDeletes.current));
      }
    }
    return <>
      <header><h2 id="inboxTitle">站内信</h2><form method="dialog"><button ref={close} type="submit" autoFocus>关闭</button></form></header>
      <p id="inboxStatus" role="status">{status}</p>
      <div className="announcement-list" id="inboxAnnouncements" ref={list}>
        {posts?.length===0&&<p>暂无公告</p>}
        {posts?.map(post=><article className="inbox-post" key={post.id}>
          <details onToggle={event=>{if(event.currentTarget.open)void mark(post);}}>
            <summary><strong>{post.title}</strong><time dateTime={new Date(post.published_at).toISOString()}>{dateFormat.format(post.published_at)}</time><small className="announcement-unread" hidden={!post.unread}>未读</small></summary>
            <p>{post.body}</p>
          </details>
          <button type="button" aria-label={`删除站内信 ${post.title}`} disabled={deleting.has(post.id)} onClick={()=>void remove(post)}>删除</button>
        </article>)}
      </div>
    </>;
  }

  createRoot(dialog).render(<Inbox/>);
  document.addEventListener('visibilitychange',refreshUnread);
  window.addEventListener('focus',refreshUnread);
  window.setInterval(refreshUnread,45000);
  return {
    refreshUnread,
    setAccount(account: string|null) {
      if(account===store.getState().account) return;
      unreadRequest++;
      if(dialog.open) dialog.close();
      store.setState(({generation})=>({account,generation:generation+1,unread:0}));
      void refreshUnread();
    },
  };
}

