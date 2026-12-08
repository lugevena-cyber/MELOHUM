(() => {
 const el=id=>document.getElementById(id);
 window.MeldInbox=MeldWorkspaceUI.mountInbox(el('inboxDialog'),el('workspaceInboxLauncher'));
 window.MeldAdmin=MeldWorkspaceUI.mountAdmin(el('adminOverviewDialog'),el('workspaceAdminLauncher'),window.MeldInbox.refreshUnread);
 const url=new URL(location.href);
 if(url.searchParams.get('login')==='failed'){
  url.searchParams.delete('login');
  history.replaceState(history.state,'',url);
  window.addEventListener('load',()=>showToast('授权登录未完成，请重新登录'),{once:true});
 }
})();
