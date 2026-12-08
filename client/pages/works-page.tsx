export function WorksPage() {
  return (
    <section className="view-panel production-workspace works-view" id="worksView" aria-labelledby="worksTitle" hidden>
      <header className="collection-heading">
        <div>
          <h1 id="worksTitle">我的作品</h1>
          <p className="lede">查找、试听和管理已保存的音乐项目。</p>
        </div>
        <div className="collection-actions">
          <span data-audio-control="worksNewBtn" style={{display:"contents"}} />
          <span data-audio-control="worksSaveBtn" style={{display:"contents"}} />
        </div>
      </header>

      <section className="library-stats" aria-label="作品统计">
        <div><span>作品总数</span><strong id="projectTotal">00</strong><small>PROJECTS</small></div>
        <div><span>累计音符</span><strong id="projectNotesTotal">000</strong><small>NOTES</small></div>
        <div><span>最近编辑</span><strong id="projectLatest">—</strong><small>LAST EDITED</small></div>
        <div className="library-stats-note">
          <i></i>
          <span id="libraryStorageCopy">未连接云端<br /><small>登录后可跨设备同步作品</small></span>
        </div>
      </section>

      <section className="library-panel">
        <div className="library-toolbar">
          <div className="project-filters" aria-label="作品筛选">
            <span data-audio-control="projectFilters" style={{display:"contents"}} />
          </div>
          <label className="project-search">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.5" />
              <path d="m13 13 4 4" />
            </svg>
            <span data-audio-control="projectSearch" style={{display:"contents"}} />
          </label>
        </div>

        <div className="project-grid" id="projectGrid"></div>

        <div className="project-empty" id="projectEmpty">
          <h2>暂无作品</h2>
          <p>录制一段哼唱或载入示例，识别完成后就能将它保存到这里。</p>
          <div className="empty-actions">
            <span data-audio-control="projectClearFilter" style={{display:"contents"}} />
            <span data-audio-control="emptyBackBtn" style={{display:"contents"}} />
            <span data-audio-control="emptyDemoBtn" style={{display:"contents"}} />
          </div>
        </div>
      </section>
    </section>
  );
}
