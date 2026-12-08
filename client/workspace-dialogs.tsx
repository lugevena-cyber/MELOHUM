function DeleteTracksDialog() { return <dialog className="auth-dialog" id="deleteTracksDialog" />; }

function AssistantReadingDialog() {
  return (
    <div id="assistantReadingHost" style={{display:"contents"}} />
  );
}

function HelpDialog() {
  return (
    <span data-audio-control="helpDialog" style={{display:"contents"}} />
  );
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
      <p className="auth-footnote">使用 ChatGPT 登录；你的账户数据云端保存。</p>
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
    <HelpDialog />
    <ProjectDialog />
    <DeleteDialog />
    <PatchDialog />
    <RenameArrangementTrackDialog />
    <TrackDialog />
    <AuthDialog />
    <InboxDialog />
    <AdminOverviewDialog />
    <div className="toast" id="toast" role="status" aria-live="polite" />
  </>;
}
