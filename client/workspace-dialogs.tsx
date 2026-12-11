import { useLayoutEffect,useRef } from "react";
import { createStore,useStore } from "zustand";
import { useWorkspacePage } from "./workspace-location";
import type { WorkspacePage } from "./workspace-routes";

function DeleteTracksDialog() { return <dialog className="auth-dialog" id="deleteTracksDialog" />; }

function AssistantReadingDialog() {
  return (
    <div id="assistantReadingHost" style={{display:"contents"}} />
  );
}

const help=createStore(()=>null as {opener:HTMLElement;page:WorkspacePage}|null);
export function WorkspaceHelpButton(){
  const page=useWorkspacePage();
  return <button className="icon-button" id="helpBtn" type="button" aria-label="使用帮助" aria-haspopup="dialog"
    onClick={event=>help.setState({opener:event.currentTarget,page},true)}>?</button>;
}

export function WorkspaceHelpDialog(){
  const request=useStore(help),page=useWorkspacePage();
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const dialog=ref.current;
    if(!dialog)return;
    if(request?.page===page&&!dialog.open)dialog.showModal();
    else if((!request||request.page!==page)&&dialog.open)dialog.close();
  },[request,page]);
  return <dialog ref={ref} className="help-dialog" id="helpDialog" aria-labelledby="workspaceHelpTitle"
    onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close();}}
    onClose={()=>{if(ref.current?.open)return;help.setState(null,true);if(request?.page===page)request.opener.focus({preventScroll:true});}}>
    <form method="dialog"><button className="dialog-close" id="helpCloseBtn" type="submit" aria-label="关闭" autoFocus>×</button></form>
    <p className="eyebrow"><span>HOW IT WORKS</span> / 30 SECONDS</p>
    <h2 id="workspaceHelpTitle">从一句哼唱开始</h2>
    <ol>
      <li><b>01</b><span><strong>捕捉</strong>点击录音键哼唱 5–20 秒，或上传已有的人声音频。</span></li>
      <li><b>02</b><span><strong>识别</strong>音高曲线会实时出现；停止后自动计算主音、调式和音阶。</span></li>
      <li><b>03</b><span><strong>配器</strong>选择喜欢的乐器音色，试听、调整速度、导出 MIDI。</span></li>
    </ol>
    <p className="dialog-tip">提示：用“嘟”或“啦”保持单音哼唱，识别效果最好。建议佩戴耳机以避免伴奏串音。</p>
  </dialog>;
}

function ProjectDialog() { return <dialog className="project-dialog" id="projectDialog" />; }

function DeleteDialog() { return <dialog className="delete-dialog" id="deleteDialog" aria-labelledby="reactConfirmTitle" />; }

function PatchDialog() { return <dialog className="project-dialog patch-dialog" id="patchDialog" />; }

function RenameArrangementTrackDialog() { return <dialog className="account-workspace-dialog" id="renameArrangementTrackDialog" />; }

function TrackDialog() { return <dialog className="track-dialog" id="trackDialog" aria-labelledby="trackDialogTitle" aria-describedby="trackDialogCopy" />; }

function AuthDialog() {
  return (
    <dialog className="auth-dialog" id="authDialog" aria-labelledby="authTitle">
      <div id="authInteractive"></div>
      <div id="backendAccountHost"></div>
      <span id="authStorageNoteHost" style={{display:"contents"}} />
    </dialog>
  );
}

function InboxDialog() {
  return <dialog className="account-workspace-dialog" id="inboxDialog" aria-labelledby="inboxTitle" />;
}

function AdminOverviewDialog() {
  return <dialog className="account-workspace-dialog" id="adminOverviewDialog" aria-labelledby="adminOverviewTitle" />;
}

export function WorkspaceDialogs() {
  return <>
    <DeleteTracksDialog />
    <AssistantReadingDialog />
    <span data-audio-control="helpDialog" style={{display:"contents"}} />
    <ProjectDialog />
    <DeleteDialog />
    <PatchDialog />
    <RenameArrangementTrackDialog />
    <TrackDialog />
    <AuthDialog />
    <InboxDialog />
    <AdminOverviewDialog />
    <span id="workspaceToastHost" style={{display:"contents"}} />
  </>;
}
