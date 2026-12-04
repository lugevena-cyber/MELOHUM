export const workspacePages = {
  studio: { label: '创作台', shortcuts: 'SPACE 播放 · R 录音' },
  works: { label: '我的作品', shortcuts: 'LOCAL LIBRARY' },
  lab: { label: '音色实验室', shortcuts: 'A–K 演奏 · SPACE 琶音' },
  arrangement: { label: '编曲台', shortcuts: 'A–K 演奏 · R 分轨录制 · SPACE 播放/停止' },
  score: { label: '智能乐谱', shortcuts: 'LOCAL LIBRARY' },
  sounds: { label: '采样库', title: '开放采样库', shortcuts: 'LOCAL LIBRARY' },
} as const;

export type WorkspacePage = keyof typeof workspacePages;
export const workspacePageIds = Object.keys(workspacePages) as WorkspacePage[];

export function isWorkspacePage(value: unknown): value is WorkspacePage {
  return typeof value === 'string' && Object.hasOwn(workspacePages, value);
}

export function resolveWorkspacePage(value: unknown): WorkspacePage | undefined {
  if (value === 'hongkong') return 'arrangement';
  if (value === 'dx7') return 'sounds';
  return isWorkspacePage(value) ? value : undefined;
}

export function workspaceRoute(search: string): WorkspacePage | 'hongkong' | 'dx7' {
  const query = new URLSearchParams(search);
  const page = query.get('page');
  if (page === 'dx7' || page === 'hongkong' || isWorkspacePage(page)) return page;
  if (query.get('study') === 'hong-kong') return 'hongkong';
  return query.has('stems') ? 'arrangement' : 'studio';
}
