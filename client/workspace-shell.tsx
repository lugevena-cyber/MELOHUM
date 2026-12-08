import type { ReactNode } from 'react';
import { WorkspaceNav } from './workspace-nav';

export function WorkspaceShell({children}: {children: ReactNode}) {
  return <>
    <div className="page-noise" aria-hidden="true"></div>
    <div className="app-shell">
      <header className="topbar">
        <span data-audio-control="home" style={{display:"contents"}} />

        <nav className="main-nav" aria-label="主导航">
          <WorkspaceNav view="studio" />
        </nav>

        <div className="top-actions">
          <span className="save-state" id="cloudStatus"><i></i> 未连接云端</span>
          <span data-audio-control="helpBtn" style={{display:"contents"}} />
          <span id="workspaceInboxLauncher" style={{display:"contents"}} />
          <span id="workspaceAdminLauncher" style={{display:"contents"}} />
          <span data-audio-control="saveProjectBtn" style={{display:"contents"}} />
          <span data-audio-control="exportBtn" style={{display:"contents"}} />
          <span data-audio-control="authBtn" style={{display:"contents"}} />
        </div>
        <div id="workspaceToolbar" className="workspace-toolbar" role="region" aria-label="当前工作区工具" hidden></div>
      </header>

      <aside className="standalone-mode-note" id="standaloneModeNote" hidden><strong>离线文件模式 · 真实采样已内置</strong><span>可直接试听、编曲与导出 MIDI。账户数据库请双击“启动Melohum.cmd”，或查看随包的“离线使用说明”。</span></aside>
      {children}

      <footer className="site-footer">
        <span>Melohum / 让旋律先被听见</span>
        <span>所有声音均在你的浏览器中处理</span>
        <span>SPACE 播放 · R 录音</span>
      </footer>
    </div>
  </>;
}
