import { WorkspacePanel } from "../workspace-location";
import { SoundBrowser } from '../sound-browser';

export function SoundsPage() {
  return (
    <WorkspacePanel page="sounds" className="sound-library" aria-labelledby="soundsTitle">
      <header className="sound-library-heading">
        <p className="eyebrow">Uh Hum 嗯哼编曲 / OPEN SAMPLES</p>
        <h1 id="soundsTitle">开放采样库</h1>
        <p>试听和下载免费采样。每条都附原创来源与许可证。</p>
      </header>
      <section id="soundBrowser" className="sound-browser" aria-label="浏览采样">
        <SoundBrowser />
      </section>
      <section className="sound-packs" aria-labelledby="soundPacksTitle">
        <h2 id="soundPacksTitle">更多完整音色包</h2>
        <ul>
          <li><a href="https://github.com/facebookincubator/Meta-open-sound#collections" target="_blank" rel="noopener noreferrer">Meta Open Sound</a><p>钢琴与吉他为 CC0。Oculus 音效适用 CC BY 4.0，需署名。</p></li>
          <li><a href="https://github.com/alex-esc/sample-pi#sample-pi" target="_blank" rel="noopener noreferrer">Sample Pi</a><p>鼓、电子低音与氛围采样。原仓库记录了采样出处。</p></li>
          <li><a href="https://kenney.nl/assets/impact-sounds" target="_blank" rel="noopener noreferrer">Kenney Impact Sounds</a><p>CC0 撞击与拟音。适合鼓组叠层和段落转场，可从官网下载。</p></li>
          <li><a href="https://github.com/sgossner/VCSL" target="_blank" rel="noopener noreferrer">Versilian Community Sample Library</a><p>CC0 管弦乐音色库，可在原仓库下载。</p></li>
        </ul>
      </section>
      <details className="sound-extra sound-browser">
        <summary>Yamaha DX7 原厂音色</summary>
        <div id="dx7LibraryHost"></div>
      </details>
      <details className="sound-extra sound-browser">
        <summary>Hong Kong 原曲采样</summary>
        <span data-audio-control="hongKongLoading" style={{display:"contents"}} /><div id="hongKongLibraryHost"></div>
      </details>
    </WorkspacePanel>
  );
}
