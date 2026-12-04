import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { create } from 'zustand';
import { SoundBrowser } from './sound-browser';
import type { SoundLibrary } from './sound-browser';
import { WorkspaceNav } from './workspace-nav';
import type { WorkspaceNavigation } from './workspace-navigation';
import { labels, layouts } from './workspace-toolbar-layout';
export { createArrangementRollHeader } from './arrangement-roll-header';
export { createArrangementSections } from './arrangement-sections';

type Pressed = boolean | 'mixed' | undefined;
type Command = {
  selector: string;
  label: string;
  hidden: boolean;
  disabled: boolean;
  pressed: Pressed;
};
type ToolbarState = {
  view: string;
  quick: Command[];
  groups: Array<{ name: string; commands: Command[] }>;
  openMenu: string | null;
};

const useToolbar = create<ToolbarState>(() => ({
  view: '', quick: [], groups: [], openMenu: null,
}));
const targetFor = (selector: string) => document.querySelector<HTMLElement>(selector);
const hidden = (element: HTMLElement) => !element.isConnected || Boolean(element.closest('[hidden]'));
const disabled = (element: HTMLElement) => element.matches(':disabled,[aria-disabled="true"]');

function readCommand(selector: string): Command | null {
  const target = targetFor(selector);
  if (!target) return null;
  const pressed = target.getAttribute('aria-pressed') ?? target.getAttribute('aria-expanded');
  return {
    selector,
    label: labels[target.id] || target.getAttribute('aria-label') ||
      (target.matches('.sound-packs') ? '更多完整音色包' : (target.textContent ?? '').trim().replace(/\s+/g,' ')),
    hidden: hidden(target),
    disabled: disabled(target),
    pressed: pressed === 'mixed' ? 'mixed' : pressed === null ? undefined : pressed === 'true',
  };
}

function reveal(target: HTMLElement) {
  for (let parent: HTMLElement | null = target; parent; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement) parent.open = true;
  }
  const focus = target.matches('input,select,textarea') ? target : target.querySelector<HTMLElement>(':scope > summary');
  target.scrollIntoView({ block:'start' });
  focus?.focus({ preventScroll:true });
}

function ToolbarCommand({ command }: { command: Command }) {
  function run(button: HTMLButtonElement) {
    const target = targetFor(command.selector);
    if (!target || hidden(target) || disabled(target)) return;
    const menu = button.closest('details');
    if (menu) {
      useToolbar.setState({ openMenu:null });
      menu.querySelector('summary')?.focus();
    }
    if (target.matches('button,a[href]')) target.click();
    else reveal(target);
    const panelId = target.dataset.timelinePanel;
    const panel = panelId && document.getElementById(panelId);
    if (panel instanceof HTMLDetailsElement && panel.open) reveal(panel);
  }

  return <button type="button" data-command={command.selector} hidden={command.hidden}
    disabled={command.disabled} aria-pressed={command.pressed}
    onClick={event=>run(event.currentTarget)}>{command.label}</button>;
}

function WorkspaceToolbar() {
  const {view,quick,groups,openMenu} = useToolbar();
  return <>
    <div className="workspace-quick-actions">
      {quick.map(command=><ToolbarCommand key={command.selector} command={command} />)}
    </div>
    <div className="workspace-tool-menus" key={view}>
      {groups.map(({name,commands})=><details key={name} hidden={commands.every(command=>command.hidden)}
        open={openMenu===name} onToggle={event=>{
          const current = useToolbar.getState().openMenu;
          if (event.currentTarget.open) useToolbar.setState({openMenu:name});
          else if (current===name) useToolbar.setState({openMenu:null});
        }}>
        <summary>{name}</summary>
        <div className="workspace-tool-list">
          {commands.map(command=><ToolbarCommand key={command.selector} command={command} />)}
        </div>
      </details>)}
    </div>
  </>;
}

function mountToolbar(bar: HTMLElement, main: HTMLElement, header: HTMLElement, navigation: WorkspaceNavigation) {
  // Until each page migrates, its original controls own the project and playback state.
  const sources = new MutationObserver(scheduleRefresh);
  let frame = 0;
  let observedView: string | undefined;
  let previousSnapshot = '';

  function refresh() {
    frame = 0;
    const view = navigation.getView();
    const layout = Object.hasOwn(layouts,view) ? layouts[view] : undefined;
    const readCommands = (selectors: string[]) => selectors.map(readCommand).filter(command=>command!==null);
    const quick = readCommands(layout?.quick ?? []);
    const groups = Object.entries(layout?.groups ?? {}).map(([name,selectors])=>({name,commands:readCommands(selectors)}));
    const snapshot = {view,quick,groups};
    const signature = JSON.stringify(snapshot);
    if (observedView !== view) {
      observedView = view;
      sources.disconnect();
      for (const command of [...quick,...groups.flatMap(group=>group.commands)]) {
        const target = targetFor(command.selector);
        if (target?.matches('button,a')) sources.observe(target,{subtree:true,childList:true,characterData:true});
      }
      bar.hidden = !layout;
    }
    if (signature === previousSnapshot) return;
    previousSnapshot = signature;
    const current = useToolbar.getState();
    const openMenu = current.view===view && groups.some(group=>group.name===current.openMenu &&
      group.commands.some(command=>!command.hidden)) ? current.openMenu : null;
    useToolbar.setState({...snapshot,openMenu});
  }

  function scheduleRefresh() {
    if (!frame) frame = requestAnimationFrame(refresh);
  }

  function dismiss(restoreFocus = false) {
    const menu = bar.querySelector<HTMLDetailsElement>('details[open]');
    if (!menu) return false;
    useToolbar.setState({openMenu:null});
    if (restoreFocus) menu.querySelector('summary')?.focus();
    return true;
  }

  navigation.subscribe(scheduleRefresh);
  new MutationObserver(scheduleRefresh).observe(main,{
    subtree:true,attributes:true,attributeFilter:['hidden','disabled','aria-disabled','aria-pressed','aria-expanded','aria-label','open'],
  });
  document.addEventListener('pointerdown',event=>{
    if (event.target instanceof Node && !bar.contains(event.target)) dismiss();
  });
  bar.addEventListener('keydown',event=>{
    if (event.key==='Escape' && dismiss(true)) {
      event.preventDefault();
      event.stopPropagation();
    }
  });
  new ResizeObserver(()=>{
    document.documentElement.style.setProperty('--workspace-header-height',header.offsetHeight+'px');
  }).observe(header);
  refresh();
  createRoot(bar).render(<WorkspaceToolbar />);
}

function ActiveWorkspaceNav({ navigation }: { navigation: WorkspaceNavigation }) {
  const view = useSyncExternalStore(navigation.subscribe, navigation.getView);
  return <WorkspaceNav view={view} onNavigate={navigation.navigate} />;
}

const bar = document.getElementById('workspaceToolbar');
const header = bar?.closest('header');
const nav = document.querySelector<HTMLElement>('.main-nav');
const main = document.querySelector('main');
const workspace = window as Window & {
  MeldWorkspacePages?: WorkspaceNavigation;
  MeldSoundBrowser?: SoundLibrary;
};
const { MeldWorkspacePages: navigation, MeldSoundBrowser: soundLibrary } = workspace;
const soundBrowser = document.getElementById('soundBrowser');
if (soundBrowser && soundLibrary) {
  const root = createRoot(soundBrowser);
  flushSync(() => root.render(<SoundBrowser library={soundLibrary} />));
}
if (navigation && nav) createRoot(nav).render(<ActiveWorkspaceNav navigation={navigation} />);
if (navigation && bar && header && main) mountToolbar(bar,main,header,navigation);
