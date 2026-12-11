import { WorkspacePanel } from "../workspace-location";
export function WorksPage() {
  return (
    <WorkspacePanel page="works" className="production-workspace works-view" aria-labelledby="worksTitle">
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

      <section className="library-stats" id="libraryStatsHost" aria-label="作品统计"></section>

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

        <div id="projectGridHost" style={{display:"contents"}}></div>
        <div data-audio-control="projectEmptyState" style={{display:"contents"}} />
      </section>
    </WorkspacePanel>
  );
}
