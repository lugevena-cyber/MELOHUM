export function WorksPage() {
  return (
    <section className="view-panel production-workspace works-view" id="worksView" aria-labelledby="worksTitle" hidden>
      <header className="collection-heading">
        <div>
          <h1 id="worksTitle">我的作品</h1>
          <p className="lede">查找、试听和管理已保存的音乐项目。</p>
        </div>
        <div className="collection-actions">
          <button className="outline-action" id="worksNewBtn" type="button">＋ 新建作品</button>
          <button className="solid-action" id="worksSaveBtn" type="button">保存当前旋律</button>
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
            <button className="active" type="button" data-project-filter="all">全部</button>
            <button type="button" data-project-filter="major">大调</button>
            <button type="button" data-project-filter="minor">小调</button>
            <button type="button" data-project-filter="unknown">未识别调性</button>
          </div>
          <label className="project-search">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.5" />
              <path d="m13 13 4 4" />
            </svg>
            <input id="projectSearch" type="search" placeholder="搜索作品名称、调性或音色" />
          </label>
        </div>

        <div className="project-grid" id="projectGrid"></div>

        <div className="project-empty" id="projectEmpty">
          <h2>暂无作品</h2>
          <p>录制一段哼唱或载入示例，识别完成后就能将它保存到这里。</p>
          <div className="empty-actions">
            <button className="outline-action" id="projectClearFilter" type="button" hidden>清除筛选</button>
            <button className="solid-action" id="emptyBackBtn" type="button">去创作台</button>
            <button className="outline-action" id="emptyDemoBtn" type="button">载入示例旋律</button>
          </div>
        </div>
      </section>
    </section>
  );
}
