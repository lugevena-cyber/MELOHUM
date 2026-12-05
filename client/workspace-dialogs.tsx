function DeleteTracksDialog() {
  return (
    <dialog className="auth-dialog" id="deleteTracksDialog" aria-labelledby="deleteTracksTitle">
      <h2 id="deleteTracksTitle">删除音轨</h2>
      <form id="deleteTracksForm">
        <label>轨道编号<input id="deleteTrackNumbers" required autoComplete="off" aria-describedby="deleteTracksHint" /></label>
        <p id="deleteTracksHint">可输入 01、1 或 01-03。多条用逗号或顿号分隔，例如 01、07。</p>
        <output id="deleteTracksStatus" role="status"></output>
        <div className="dialog-actions"><button type="button" id="cancelDeleteTracks">取消</button><button type="submit">删除所选音轨</button></div>
      </form>
    </dialog>
  );
}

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

function ProjectDialog() {
  return (
    <dialog className="project-dialog" id="projectDialog">
      <button className="dialog-close" id="projectDialogCloseBtn" type="button" aria-label="关闭">×</button>
      <p className="eyebrow"><span>SAVE PROJECT</span> / LOCAL LIBRARY</p>
      <h2 id="projectDialogTitle">保存这段旋律</h2>
      <form id="projectForm">
        <label>
          <span>作品名称</span>
          <input id="projectNameInput" type="text" maxLength={42} placeholder="给这段旋律一个名字" required />
        </label>
        <label>
          <span>创作备注 <small>可选</small></span>
          <textarea id="projectMemoInput" maxLength={140} placeholder="记录灵感、编曲方向或下一次想尝试的声音…"></textarea>
        </label>
        <div className="project-form-summary" id="projectFormSummary"></div>
        <div className="dialog-actions">
          <button className="outline-action" id="projectCancelBtn" type="button">取消</button>
          <button className="solid-action" type="submit" id="projectSubmitBtn">保存到我的作品</button>
        </div>
      </form>
    </dialog>
  );
}

function DeleteDialog() {
  return (
    <dialog className="delete-dialog" id="deleteDialog">
      <span className="delete-icon" aria-hidden="true">×</span>
      <p className="eyebrow"><span>REMOVE PROJECT</span> / PLEASE CONFIRM</p>
      <h2 id="deleteDialogTitle">移除这首作品？</h2>
      <p id="deleteDialogCopy">作品会从当前浏览器中删除，此操作无法撤销。</p>
      <div className="dialog-actions">
        <button className="outline-action" id="deleteCancelBtn" type="button">保留作品</button>
        <button className="danger-action" id="deleteConfirmBtn" type="button">确认移除</button>
      </div>
    </dialog>
  );
}

function PatchDialog() {
  return (
    <dialog className="project-dialog patch-dialog" id="patchDialog">
      <button className="dialog-close" id="patchDialogCloseBtn" type="button" aria-label="关闭">×</button>
      <p className="eyebrow"><span>SAVE SOUND</span> / CUSTOM PATCH</p>
      <h2>保存这个音色</h2>
      <form id="patchForm">
        <label>
          <span>音色名称</span>
          <input id="patchNameInput" type="text" maxLength={32} placeholder="例如：雾中的电吉他" required />
        </label>
        <div className="project-form-summary" id="patchFormSummary"></div>
        <div className="dialog-actions">
          <button className="outline-action" id="patchCancelBtn" type="button">取消</button>
          <button className="solid-action" type="submit">保存并同步</button>
        </div>
      </form>
    </dialog>
  );
}

function RenameArrangementTrackDialog() {
  return (
    <dialog className="account-workspace-dialog" id="renameArrangementTrackDialog" aria-labelledby="renameArrangementTrackTitle">
      <header><h2 id="renameArrangementTrackTitle">重命名音轨</h2><form method="dialog"><button type="submit">取消</button></form></header>
      <form id="renameArrangementTrackForm">
        <label>音轨名称 <input id="renameArrangementTrackInput" required maxLength={60} /></label>
        <button className="solid-action" type="submit">保存名称</button>
      </form>
    </dialog>
  );
}

function TrackDialog() {
  return (
    <dialog className="track-dialog" id="trackDialog" aria-labelledby="trackDialogTitle" aria-describedby="trackDialogCopy">
      <button className="dialog-close" id="trackDialogCloseBtn" type="button" aria-label="关闭">×</button>
      <h2 id="trackDialogTitle">添加一条音轨</h2>
      <p className="track-dialog-copy" id="trackDialogCopy">选一个音色，为新音轨录制或填写音符。</p>
      <label className="track-instrument-search">搜索音色
        <input type="search" id="trackInstrumentSearch" placeholder="钢琴、贝斯、DX7…" autoComplete="off" autoFocus />
      </label>
      <p className="track-instrument-status" id="trackInstrumentStatus" role="status"></p>
      <div className="track-instrument-choices" id="trackInstrumentChoices"></div>
    </dialog>
  );
}

function AuthDialog() {
  return (
    <dialog className="auth-dialog" id="authDialog">
      <button className="dialog-close" id="authCloseBtn" type="button" aria-label="关闭">×</button>
      <p className="eyebrow" id="authEyebrow"><span>CLOUD SYNC</span> / YOUR ACCOUNT</p>
      <h2 id="authTitle">登录 Melohum</h2>
      <p className="auth-copy" id="authCopy">登录后，作品、编曲和自定义音色会同步到你的云端账户。</p>
      <div className="auth-tabs">
        <button className="active" type="button" data-auth-mode="login">登录</button>
        <button type="button" data-auth-mode="signup">创建账户</button>
      </div>
      <a id="chatgptLoginLink" className="outline-action" href="/signin-with-chatgpt?return_to=%2F" target="_top" hidden>也可使用 ChatGPT 登录</a>
      <div className="auth-social" id="authSocial" hidden>
        <a className="outline-action" data-social-provider="google" href="/api/auth/google/start" target="_top" hidden>使用 Google 登录</a>
        <a className="outline-action" data-social-provider="wechat" href="/api/auth/wechat/start" target="_top" hidden>微信扫码登录</a>
        <small>首次授权自动创建账户，无需填写本站验证码。</small>
      </div>
      <p id="authServiceStatus" className="auth-service-status" role="status" hidden></p>
      <form id="authForm">
        <label>
          <span>邮箱</span>
          <input id="authEmailInput" type="email" maxLength={254} autoComplete="email" placeholder="you@example.com" required />
        </label>
        <div id="authCodeBlock" hidden>
          <p id="authCodeHint" className="auth-hint">先获取邮箱验证码，再设置本站密码。</p>
          <button id="authSendCodeBtn" type="button" className="outline-action">发送验证码</button>
          <label id="authCodeLabel" hidden><span>邮箱验证码</span><input id="authCodeInput" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" placeholder="邮件中的 6 位数字" /></label>
        </div>
        <label id="authPasswordLabel">
          <span id="authPasswordCaption">Melohum 网站密码</span>
          <input id="authPasswordInput" type="password" autoComplete="current-password" minLength={8} maxLength={16} pattern="(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9]{8,16}" placeholder="8–16 位字母和数字" required />
          <small className="auth-hint">仅限字母和数字，且两者都要包含。这是本站密码，与邮箱本身的密码无关。</small>
        </label>
        <label id="authConfirmLabel" hidden><span>确认本站密码</span><input id="authConfirmInput" type="password" autoComplete="new-password" minLength={8} maxLength={16} placeholder="再次输入相同密码" /></label>
        <button id="authForgotBtn" type="button" className="text-button">忘记密码？</button>
        <p className="auth-message" id="authMessage"></p>
        <div className="dialog-actions">
          <button className="outline-action" id="authCancelBtn" type="button">稍后</button>
          <button className="solid-action" type="submit" id="authSubmitBtn">登录并同步</button>
        </div>
      </form>
      <section className="backend-account-panel" aria-label="用户数据存储"><output id="backendDataStatus" aria-live="polite">正在检查用户数据服务…</output><div><button type="button" id="backendSyncBtn">立即保存修改</button><button type="button" id="backendImportGuestBtn">导入本机访客数据</button><button type="button" id="backendRecoveryBtn">备份当前编辑数据</button></div></section>
      <p className="auth-footnote">使用 ChatGPT 登录；你的账户数据云端保存。</p>
      <button className="text-button auth-logout" id="authLogoutBtn" type="button" hidden>退出当前账户</button>
    </dialog>
  );
}

function InboxDialog() {
  return (
    <dialog className="account-workspace-dialog" id="inboxDialog" aria-labelledby="inboxTitle">
      <header><h2 id="inboxTitle">站内信</h2><form method="dialog"><button type="submit" autoFocus>关闭</button></form></header>
      <p id="inboxStatus" role="status"></p>
      <div className="announcement-list" id="inboxAnnouncements"></div>
    </dialog>
  );
}

function AdminOverviewDialog() {
  return (
    <dialog className="account-workspace-dialog" id="adminOverviewDialog" aria-labelledby="adminOverviewTitle">
      <header><h2 id="adminOverviewTitle">Melohum 管理台</h2><form method="dialog"><button type="submit" autoFocus>关闭</button></form></header>
      <section>
        <h3>站点概览</h3>
        <p id="adminOverviewStatus" role="status"></p>
        <dl className="admin-metrics" id="adminOverviewMetrics"></dl>
        <a href="/ai-settings.html">AI 服务设置</a>
      </section>
      <section>
        <h3>API 用量</h3>
        <label>统计范围 <select id="adminUsageRange"><option value="7">最近 7 天</option><option value="1">今天</option></select></label>
        <p id="adminUsageStatus" role="status"></p>
        <div className="admin-table-wrap" id="adminUsageTable" hidden>
          <table><thead><tr><th scope="col">功能</th><th scope="col">请求</th><th scope="col">失败</th><th scope="col">输入 Token</th><th scope="col">输出 Token</th></tr></thead><tbody id="adminUsageRows"></tbody></table>
        </div>
        <p className="admin-note">按 UTC 日期统计。Token 仅汇总模型返回的用量，统计从此功能上线后开始。</p>
      </section>
      <section>
        <h3>站点公告</h3>
        <form id="adminAnnouncementForm">
          <label>标题 <input name="title" required maxLength={100} /></label>
          <label>正文 <textarea name="body" required maxLength={4000} rows={4}></textarea></label>
          <button className="solid-action" type="submit">发布到站内信</button>
        </form>
        <p id="adminAnnouncementStatus" role="status"></p>
        <div className="announcement-list" id="adminAnnouncements"></div>
      </section>
    </dialog>
  );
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
