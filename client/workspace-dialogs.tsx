function DeleteTracksDialog() { return <dialog className="auth-dialog" id="deleteTracksDialog" />; }

function AssistantReadingDialog() {
  return (
    <dialog id="assistantReadingDialog" aria-labelledby="assistantReadingTitle">
      <header>
        <h2 id="assistantReadingTitle">AI 助手对话</h2>
        <form method="dialog"><button type="submit" autoFocus>收起</button></form>
      </header>
      <div className="assistant-reading-messages" id="assistantReadingMessages" role="log" aria-label="AI 助手对话内容" tabIndex={0}></div>
      <footer className="assistant-reading-footer">
        <button type="button" id="assistantReadingLatest" disabled>跳到最新</button>
        <button type="button" className="solid-action" id="assistantReadingApply" hidden>应用到编曲</button>
      </footer>
    </dialog>
  );
}

function HelpDialog() {
  return (
    <dialog className="help-dialog" id="helpDialog">
      <button className="dialog-close" id="helpCloseBtn" type="button" aria-label="关闭">×</button>
      <p className="eyebrow"><span>HOW IT WORKS</span> / 30 SECONDS</p>
      <h2>从一句哼唱开始</h2>
      <ol>
        <li><b>01</b><span><strong>捕捉</strong>点击录音键哼唱 5–20 秒，或上传已有的人声音频。</span></li>
        <li><b>02</b><span><strong>识别</strong>音高曲线会实时出现；停止后自动计算主音、调式和音阶。</span></li>
        <li><b>03</b><span><strong>配器</strong>选择喜欢的乐器音色，试听、调整速度、导出 MIDI。</span></li>
      </ol>
      <p className="dialog-tip">提示：用“嘟”或“啦”保持单音哼唱，识别效果最好。建议佩戴耳机以避免伴奏串音。</p>
    </dialog>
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
