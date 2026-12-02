(() => {
 const el=id=>document.getElementById(id);
 const admin=el('adminOverviewDialog'),inbox=el('inboxDialog');
 const composer=el('adminAnnouncementForm'),usageRange=el('adminUsageRange');
 const announcementStatus=el('adminAnnouncementStatus');
 const inboxButton=el('inboxOpenBtn'),unreadBadge=el('inboxUnread');
 const features={chat:'音乐问答',song:'全曲编排',track:'单轨创作',transcription:'音频转录',score:'乐谱识别'};
 const formatNumber=new Intl.NumberFormat('zh-CN');
 const formatDate=new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'});
 let usage=null,announcementBusy=false,inboxAccount=null,unreadRequest=0;

 async function api(path,options){
  const response=await fetch(path,{cache:'no-store',...options});
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data)throw new Error(data?.error||(response.status===401?'请先登录':'暂时无法读取，请稍后重试'));
  return data;
 }

 async function loadInto(status,load){
  status.textContent='正在读取…';
  try{await load();status.textContent='';}
  catch(error){status.textContent=error.message;}
 }

 function showUnread(count){
  unreadBadge.hidden=!count;
  unreadBadge.textContent=count>99?'99+':String(count);
  inboxButton.setAttribute('aria-label',count?`站内信，${count} 条未读`:'站内信');
 }

 async function refreshUnread(){
  if(!inboxAccount||document.hidden)return;
  const request=++unreadRequest;
  try{
   const data=await api('/api/announcements/unread');
   if(request===unreadRequest)showUnread(data.unread);
  }catch{/* Keep the last confirmed count until the next refresh. */}
 }

 window.MeldInbox={setAccount(account){
  if(account===inboxAccount)return;
  inboxAccount=account;
  unreadRequest++;
  showUnread(0);
  if(inbox.open)inbox.close();
  el('inboxAnnouncements').replaceChildren();
  refreshUnread();
 }};
 document.addEventListener('visibilitychange',refreshUnread);
 window.addEventListener('focus',refreshUnread);
 window.setInterval(refreshUnread,45000);

 function inboxPost(post){
  const row=document.createElement('article'),remove=document.createElement('button');
  const item=document.createElement('details'),summary=document.createElement('summary');
  const title=document.createElement('strong'),time=document.createElement('time');
  const body=document.createElement('p'),label=document.createElement('small');
  title.textContent=post.title;
  time.dateTime=new Date(post.published_at).toISOString();
  time.textContent=formatDate.format(post.published_at);
  body.textContent=post.body;
  label.textContent='未读';
  label.className='announcement-unread';
  label.hidden=!post.unread;
  summary.append(title,time,label);
  item.append(summary,body);
  row.className='inbox-post';
  remove.type='button';
  remove.textContent='删除';
  remove.setAttribute('aria-label',`删除站内信 ${post.title}`);
  row.append(item,remove);
  let marking=false;
  const account=inboxAccount;
  item.addEventListener('toggle',async()=>{
   if(!item.open||label.hidden||marking||remove.disabled||account!==inboxAccount)return;
   marking=true;
   try{
    await api(`/api/announcements/${post.id}/read`,{method:'POST'});
    if(account!==inboxAccount)return;
    label.hidden=true;
    refreshUnread();
   }catch{if(account===inboxAccount&&item.isConnected)el('inboxStatus').textContent='暂时无法标记已读，重新展开可重试。';}
   finally{marking=false;}
  });
  remove.addEventListener('click',async()=>{
   if(remove.disabled||account!==inboxAccount||!window.confirm('从你的站内信删除这条消息？'))return;
   remove.disabled=true;
   const status=el('inboxStatus');
   status.textContent='正在删除…';
   try{
    await api(`/api/announcements/${post.id}`,{method:'DELETE'});
    if(account!==inboxAccount)return;
    refreshUnread();
    if(!row.isConnected)return;
    const host=row.parentElement;
    const next=row.nextElementSibling||row.previousElementSibling;
    row.remove();
    (next?.querySelector('button')||inbox.querySelector('header button'))?.focus();
    if(!host.children.length)await readAnnouncements(false);
    if(account===inboxAccount&&inbox.open)status.textContent='已删除';
   }catch(error){
    if(account===inboxAccount&&inbox.open)status.textContent=error.message;
   }finally{remove.disabled=false;}
  });
  return row;
 }

 function renderAnnouncements(host,announcements,manage){
  const posts=announcements.map(post=>{
   if(!manage)return inboxPost(post);
   const article=document.createElement('article'),title=document.createElement('h4');
   const time=document.createElement('time'),body=document.createElement('p');
   title.textContent=post.title;
   time.dateTime=new Date(post.published_at).toISOString();
   time.textContent=formatDate.format(post.published_at);
   body.textContent=post.body;
   article.append(title,time,body);
   if(manage){
    if(post.withdrawn_at){
     const state=document.createElement('small');state.textContent='已撤回';article.append(state);
    }else{
     const remove=document.createElement('button');
     remove.type='button';remove.textContent='撤回';
     remove.addEventListener('click',()=>withdraw(post.id));
     article.append(remove);
    }
   }
   return article;
  });
  if(!posts.length){
   const empty=document.createElement('p');empty.textContent='暂无公告';posts.push(empty);
  }
  host.replaceChildren(...posts);
 }

 async function readAnnouncements(manage){
  const account=inboxAccount;
  const data=await api(manage?'/api/admin/announcements':'/api/announcements');
  if(!manage&&(account!==inboxAccount||!inbox.open))return;
  renderAnnouncements(el(manage?'adminAnnouncements':'inboxAnnouncements'),data.announcements,manage);
  if(!manage)refreshUnread();
 }

 async function withdraw(id){
  if(announcementBusy||!window.confirm('撤回这条公告？撤回后用户将无法在站内信查看。'))return;
  await changeAnnouncement('正在撤回…','公告已撤回',()=>api('/api/admin/announcements/'+id,{method:'DELETE'}));
 }

 async function changeAnnouncement(pending,complete,change){
  announcementBusy=true;
  const submit=composer.querySelector('button[type="submit"]');
  submit.disabled=true;
  announcementStatus.textContent=pending;
  try{
   await change();
   refreshUnread();
   announcementStatus.textContent=complete;
   try{await readAnnouncements(true);}catch{announcementStatus.textContent=complete+'，重新打开管理台可刷新列表。';}
  }catch(error){announcementStatus.textContent=error.message;}
  finally{announcementBusy=false;submit.disabled=false;}
 }

 composer.addEventListener('submit',async event=>{
  event.preventDefault();
  if(announcementBusy)return;
  const data=new FormData(composer);
  await changeAnnouncement('正在发布…','公告已发布',async()=>{
   await api('/api/admin/announcements',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({title:data.get('title'),body:data.get('body')})});
   composer.reset();
  });
 });

 function renderUsage(){
  if(!usage)return;
  const entries=usageRange.value==='1'?usage.rows.filter(row=>row.day===usage.today):usage.rows;
  const rows=Object.entries(features).map(([feature,label])=>{
   const totals={requests:0,failures:0,input_tokens:0,output_tokens:0,token_reports:0};
   for(const row of entries.filter(item=>item.feature===feature)){
    for(const field of Object.keys(totals))totals[field]+=row[field];
   }
   const row=document.createElement('tr'),heading=document.createElement('th');
   heading.scope='row';heading.textContent=label;row.append(heading);
   const values=[totals.requests,totals.failures,totals.token_reports?totals.input_tokens:null,totals.token_reports?totals.output_tokens:null];
   for(const value of values){
    const cell=document.createElement('td');
    cell.textContent=value===null?'—':formatNumber.format(value);
    row.append(cell);
   }
   return row;
  });
  el('adminUsageRows').replaceChildren(...rows);
  el('adminUsageTable').hidden=false;
 }
 usageRange.addEventListener('change',renderUsage);

 async function readOverview(){
  const data=await api('/api/admin/overview');
  const counts=Object.fromEntries(data.documents.map(row=>[row.kind,row.count]));
  const rows=[
   ['邮箱注册账户',data.emailAccounts],['已保存作品',counts.projects??0],['已保存音色',counts.patches??0],['已保存素材',counts.materials??0],
   ['AI 服务',data.services.ai?'已配置':'待配置'],['音频转录',data.services.transcription?'已配置':'待配置'],
   ['Google 登录',data.services.social.includes('google')?'已配置':'待配置'],['微信登录',data.services.social.includes('wechat')?'已配置':'待配置']
  ];
  el('adminOverviewMetrics').replaceChildren(...rows.map(([key,value])=>{
   const card=document.createElement('div'),label=document.createElement('dt'),item=document.createElement('dd');
   label.textContent=key;item.textContent=typeof value==='number'?formatNumber.format(value):value;
   card.append(label,item);return card;
  }));
 }

 el('adminOpenBtn').addEventListener('click',()=>{
  el('adminOverviewMetrics').replaceChildren();
  el('adminAnnouncements').replaceChildren();
  el('adminUsageTable').hidden=true;
  admin.showModal();
  loadInto(el('adminOverviewStatus'),readOverview);
  loadInto(el('adminUsageStatus'),async()=>{usage=await api('/api/admin/usage');renderUsage();});
  loadInto(announcementStatus,()=>readAnnouncements(true));
 });
 inboxButton.addEventListener('click',()=>{
  el('inboxAnnouncements').replaceChildren();
  inbox.showModal();
  loadInto(el('inboxStatus'),()=>readAnnouncements(false));
 });

 const url=new URL(location.href);
 if(url.searchParams.get('login')==='failed'){
  url.searchParams.delete('login');
  history.replaceState(history.state,'',url);
  window.addEventListener('load',()=>showToast('授权登录未完成，请重新登录'),{once:true});
 }
})();
