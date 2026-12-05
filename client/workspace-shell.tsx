import type { ReactNode } from 'react';
import { WorkspaceNav } from './workspace-nav';

export function WorkspaceShell({children}: {children: ReactNode}) {
  return <>
    <div className="page-noise" aria-hidden="true"></div>
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Melohum 首页">
          <span className="brand-mark" aria-hidden="true"><img src="brand/melohum-circle.svg" alt="" width="48" height="48" decoding="async" fetchPriority="high" /></span>
          <span className="brand-copy">
            <strong>Melohum</strong>
            <small>哼唱作曲工作台</small>
          </span>
        </a>

        <nav className="main-nav" aria-label="主导航">
          <WorkspaceNav view="studio" />
        </nav>

        <div className="top-actions">
          <span className="save-state" id="cloudStatus"><i></i> 未连接云端</span>
          <button className="icon-button" id="helpBtn" type="button" aria-label="使用帮助">?</button>
          <button className="icon-button" id="inboxOpenBtn" type="button" aria-label="站内信" title="站内信" aria-haspopup="dialog" hidden>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></svg>
            <span id="inboxUnread" aria-hidden="true" hidden></span>
          </button>
          <button className="outline-action" id="adminOpenBtn" type="button" hidden>管理台</button>
          <button className="save-project-button" id="saveProjectBtn" type="button" disabled>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 3.5h10.5l1.5 1.5v11H4v-12.5ZM7 3.5v4h6v-4M7 16v-5h6v5" />
            </svg>
            保存作品
          </button>
          <button className="export-button" id="exportBtn" type="button" disabled>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 12v4h12v-4" />
            </svg>
            导出 MIDI
          </button>
          <button className="avatar" id="authBtn" type="button" aria-label="登录云端">登录</button>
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
