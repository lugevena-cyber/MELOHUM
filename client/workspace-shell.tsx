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
          <span id="cloudStatusHost" style={{display:"contents"}} />
          <span data-audio-control="helpBtn" style={{display:"contents"}} />
          <span id="workspaceInboxLauncher" style={{display:"contents"}} />
          <span id="workspaceAdminLauncher" style={{display:"contents"}} />
          <span data-audio-control="saveProjectBtn" style={{display:"contents"}} />
          <span data-audio-control="exportBtn" style={{display:"contents"}} />
          <span data-audio-control="authBtn" style={{display:"contents"}} />
        </div>
        <div id="workspaceToolbar" className="workspace-toolbar" role="region" aria-label="当前工作区工具" hidden></div>
      </header>

      <span id="standaloneModeHost" style={{display:"contents"}} />
      {children}

      <footer className="site-footer">
        <span>Uh Hum 嗯哼编曲 / 让旋律先被听见</span>
        <span>所有声音均在你的浏览器中处理</span>
        <span id="workspaceShortcutHost">SPACE 播放 · R 录音</span>
        <a className="site-footer-filing" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">津ICP备2026019479号-1</a>
      </footer>
    </div>
  </>;
}
