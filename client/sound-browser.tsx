import { WorkspaceButton } from "./workspace-command";
import { useEffect, useRef, useState } from 'react';

const categories = { all: '全部', keys: '键盘', guitar: '吉他', bass: '贝斯', drums: '鼓组', ambient: '氛围' } as const;
type Category = keyof typeof categories;
type Destination = 'studio' | 'lab' | 'arrangement';
type Sample = {
  id: string;
  name: string;
  en: string;
  file: string;
  category: Exclude<Category, 'all'>;
  detail: string;
  use: string;
  source: string;
  url: string;
  keywords: string;
};

export type SoundLibrary = {
  samples: readonly Sample[];
  useInstrument: (id: string, destination: Destination) => void;
  stopOtherPreviews: () => void;
  registerStop: (stop: () => void) => () => void;
};

const destinations: Array<[Destination, string]> = [
  ['studio', '创作台'], ['lab', '实验室'], ['arrangement', '加音轨'],
];

function filterSamples(samples: readonly Sample[], category: Category, query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return samples.filter(sample => {
    if (category !== 'all' && sample.category !== category) return false;
    const fields = [sample.name, sample.en, sample.detail, sample.use, sample.source,
      sample.keywords, categories[sample.category], 'cc0 1.0'].join(' ').toLowerCase();
    return terms.every(term => fields.includes(term));
  });
}

export function SoundBrowser({ library }: { library?: SoundLibrary }) {
  const [category, setCategory] = useState<Category>('all');
  const [query, setQuery] = useState('');
  const [playing, setPlaying] = useState<string>();
  const [failure, setFailure] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const session = useRef<{ id?: string; sequence: number }>({ sequence: 0 });

  function stop() {
    session.current.id = undefined;
    session.current.sequence++;
    const player = audio.current;
    if (player?.hasAttribute('src')) {
      player.pause();
      player.removeAttribute('src');
      player.load();
    }
    setPlaying(undefined);
  }

  useEffect(() => {
    if (!library) return;
    const unsubscribe = library.registerStop(stop);
    return unsubscribe;
  }, [library]);

  const samples = library?.samples ?? [];
  const visible = new Set(filterSamples(samples, category, query).map(sample => sample.id));

  function updateFilter(next: Category, text: string) {
    setCategory(next);
    setQuery(text);
    setFailure(false);
    const id = session.current.id;
    if (id && !filterSamples(samples, next, text).some(sample => sample.id === id)) stop();
  }

  async function preview(sample: Sample) {
    const player = audio.current;
    if (!player || !library) return;
    const alreadyPlaying = session.current.id === sample.id;
    stop();
    library.stopOtherPreviews();
    setFailure(false);
    if (alreadyPlaying) return;

    session.current.id = sample.id;
    const sequence = session.current.sequence;
    setPlaying(sample.id);
    player.src = `open-samples/${sample.file}`;
    try {
      await player.play();
    } catch {
      if (session.current.sequence === sequence) {
        stop();
        setFailure(true);
      }
    }
  }

  const scope = category === 'all' ? '' : categories[category] + ' · ';
  const range = category === 'all' ? '全部分类' : categories[category];
  const search = query.trim();
  const empty = search ? `「${range}」中没有匹配 “${search}” 的采样。试试清除筛选。` : `「${range}」中暂无采样。`;

  return <>
    <div className="sound-toolbar">
      <div className="sound-filters" role="group" aria-label="乐器分类">
        {(Object.keys(categories) as Category[]).map(key => (
          <WorkspaceButton key={key} type="button" data-sound-filter={key} aria-pressed={key === category}
            onClick={() => updateFilter(key, query)}>{categories[key]}</WorkspaceButton>
        ))}
      </div>
      <label className="sound-search">
        <span className="sr-only">搜索采样</span>
        <input ref={input} id="soundLibrarySearch" type="search" placeholder="搜索名称、乐器或用途" value={query}
          onChange={event => updateFilter(category, event.currentTarget.value)}
          onKeyDown={event => {
            if (event.key !== 'Escape' || !query) return;
            event.preventDefault();
            updateFilter(category, '');
          }} />
      </label>
    </div>
    <div className="sound-result-bar">
      <p id="soundLibraryCount" className="sound-count" role="status">
        {library ? `${scope}显示 ${visible.size} / ${samples.length} 条采样` : ''}
      </p>
      <WorkspaceButton type="button" id="soundLibraryReset" hidden={category === 'all' && query === ''} onClick={() => {
        updateFilter('all', '');
        input.current?.focus();
      }}>清除搜索与筛选</WorkspaceButton>
    </div>
    <ul id="soundSampleList" className="sound-sample-list">
      {samples.map(sample => (
        <li className="sound-sample" key={sample.id} data-category={sample.category} hidden={!visible.has(sample.id)}>
          <div className="sound-symbol" aria-hidden="true"><span /><span /><span /></div>
          <div className="sound-sample-info">
            <h2>{sample.name}</h2>
            <p>{sample.detail} <span aria-hidden="true">·</span> {sample.use}</p>
          </div>
          <div className="sound-attribution">
            <a href={sample.url} target="_blank" rel="noopener noreferrer">{sample.source}</a>
            <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer" className="sound-license">CC0 1.0</a>
          </div>
          <div className="sound-actions">
            <button type="button" className="sound-preview-action" data-name={sample.name}
              aria-label={`${playing === sample.id ? '停止' : '试听'} ${sample.name}`}
              onClick={() => void preview(sample)}>{playing === sample.id ? '停止' : '试听'}</button>
            {destinations.map(([destination, label]) => (
              <button key={destination} type="button" data-sample-use={destination}
                onClick={() => library?.useInstrument(sample.id, destination)}>{label}</button>
            ))}
            <a href={`open-samples/${sample.file}`} download aria-label={`下载 ${sample.name}`}><span aria-hidden="true">↓ </span>下载</a>
          </div>
        </li>
      ))}
    </ul>
    <p id="soundLibraryEmpty" className="sound-empty" hidden={!library || visible.size !== 0}>{empty}</p>
    <p id="soundPlaybackStatus" className="sound-playback-status" role="status" hidden={!failure}>
      {failure ? '试听载入失败。你可以下载文件后播放。' : ''}
    </p>
    {library && <audio ref={audio} preload="none" onEnded={stop} />}
  </>;
}
