import {useState} from 'react';
import {flushSync} from 'react-dom';
import {createRoot} from 'react-dom/client';

type Voice={id:string;name:string;bank:string;slot:number;algorithm:number};
type LibraryOptions={
  voices:readonly Voice[];
  audition:(id:string,report:(message:string)=>void)=>void;
  stop:()=>void;
  studio:(id:string)=>void;
  lab:(id:string)=>void;
  addTrack:(id:string)=>void;
};
function Dx7Library({voices,audition,stop,studio,lab,addTrack}: LibraryOptions) {
  const banks=[...new Set(voices.map(voice=>voice.bank))];
  const [bank,setBank]=useState(banks[0]??'');
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState('选择一个音色试听，或加入编曲。');
  const matches=voices.filter(voice=>voice.bank===bank&&voice.name.toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="source-instrument-library" aria-label="Yamaha DX7 可演奏音色库">
    <p className="eyebrow">YAMAHA DX7 / SIX OPERATOR FM</p>
    <h2>DX7 原厂音色 · 现在可以弹奏</h2>
    <p>8 库、256 个槽位，含重复。使用 webDX7 / MSFA 引擎读取原厂参数；可试听、进入音色实验室，或添加音轨分轨录制。</p>
    <div className="source-score-toolbar">
      <label>音色库<select id="dx7Bank" value={bank} onChange={event=>setBank(event.currentTarget.value)}>
        {banks.map(name=><option key={name} value={name}>{name}</option>)}
      </select></label>
      <label>搜索<input id="dx7Search" type="search" placeholder="E.PIANO / BASS / GUITAR…" value={query} onChange={event=>setQuery(event.currentTarget.value)} /></label>
      <button type="button" id="dx7Stop" onClick={stop}>停止试听</button>
    </div>
    <output id="dx7Status" aria-live="polite">{status}</output>
    <div id="dx7Voices" className="dx7-voice-grid">
      {matches.map(voice=><article className="dx7-voice" key={voice.id}>
        <strong>{voice.name}</strong><small>算法 {voice.algorithm}</small>
        <div className="source-tone-actions">
          <button type="button" data-dx7-play={voice.id} onClick={()=>audition(voice.id,setStatus)}>▶ 试听</button>
          <button type="button" data-dx7-studio={voice.id} onClick={()=>studio(voice.id)}>创作台</button>
          <button type="button" data-dx7-lab={voice.id} onClick={()=>lab(voice.id)}>实验室调整</button>
          <button type="button" data-dx7-track={voice.id} onClick={()=>addTrack(voice.id)}>＋ 音轨</button>
        </div>
      </article>)}
    </div>
    <p><a href="dx7/factory-roms.zip" download>下载原厂参数 ZIP</a> · <a href="dx7/ENGINE-ATTRIBUTION.txt">引擎与开源署名</a> · <a href="https://yamahablackboxes.com/collection/yamaha-dx7-synthesizer/patches/" target="_blank" rel="noopener">原厂 ROM 档案</a></p>
  </section>;
}

export function mountDx7Library(host: HTMLElement,options: LibraryOptions) {
  const root=createRoot(host);
  flushSync(()=>root.render(<Dx7Library {...options} />));
}
