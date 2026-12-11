import { useEffect,useRef,useState,useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { SoundBrowser } from './sound-browser';
import type { SoundLibrary } from './sound-browser';
import { WorkspaceNav } from './workspace-nav';
import type { WorkspaceNavigation } from './workspace-navigation';
import { labels, layouts } from './workspace-toolbar-layout';
export { createArrangementRollHeader } from './arrangement-roll-header';
export { createArrangementSections } from './arrangement-sections';

import { workspaceCommands } from "./workspace-command";

type Tool=ReturnType<typeof workspaceCommands.getState> extends ReadonlyMap<string,infer T>?T:never;
const resources:Record<string,string>={
  "#projectSearch":labels.projectSearch,"#labKeyboard":labels.labKeyboard,"#labInstrumentSearch":labels.labInstrumentSearch,
  "#myPatchGrid":labels.myPatchGrid,"#labRecordingTitle":labels.labRecordingTitle,"#inlineRollHost":labels.inlineRollHost,
  "#trackChannelDetails":labels.trackChannelDetails,"#scoreCreditFonts":labels.scoreCreditFonts,
  "#scoreKeyboardPanel":labels.scoreKeyboardPanel,"#scoreOriginalPanel":labels.scoreOriginalPanel,
  "#scoreAudioImport":labels.scoreAudioImport,"#scoreEdit":labels.scoreEdit,
  "#soundLibrarySearch":labels.soundLibrarySearch,"#soundSampleList":labels.soundSampleList,
  ".sound-packs":"更多完整音色包","#dx7LibraryHost":labels.dx7LibraryHost,"#hongKongLibraryHost":labels.hongKongLibraryHost,
};

function reveal(target:HTMLElement) {
  for(let parent:HTMLElement|null=target;parent;parent=parent.parentElement){
    if(parent instanceof HTMLDetailsElement)parent.open=true;
  }
  const focus=target.matches("input,select,textarea")?target:target.querySelector<HTMLElement>(":scope > summary");
  target.scrollIntoView({block:"start"});
  focus?.focus({preventScroll:true});
}

function WorkspaceToolbar({navigation}:{navigation:WorkspaceNavigation}) {
  const page=useSyncExternalStore(navigation.subscribe,navigation.getView);
  const commands=useSyncExternalStore(workspaceCommands.subscribe,workspaceCommands.getState);
  const [openMenu,setOpenMenu]=useState<string|null>(null);
  const content=useRef<HTMLDivElement>(null);
  const layout=layouts[page];
  useEffect(()=>setOpenMenu(null),[page]);
  useEffect(()=>{
    const close=(event:PointerEvent)=>{
      if(event.target instanceof Node&&!content.current?.contains(event.target))setOpenMenu(null);
    };
    document.addEventListener("pointerdown",close);
    return ()=>document.removeEventListener("pointerdown",close);
  },[]);
  if(!layout)return null;
  function getTool(selector:string) {
    const registered=commands.get(selector);
    if(registered)return registered;
    if(!Object.hasOwn(resources,selector))return;
    const element=document.querySelector<HTMLElement>(selector);
    if(element)return {element,label:resources[selector],disabled:false,hidden:false} satisfies Tool;
  }
  function visible(tool:Tool|undefined):tool is Tool {
    return Boolean(tool&&!tool.hidden&&tool.element.isConnected&&!tool.element.closest("[hidden]"));
  }
  function renderTool(selector:string) {
    const tool=getTool(selector);
    if(!visible(tool))return null;
    if(tool.href)return <a key={selector} href={tool.href} download={tool.download} onClick={()=>setOpenMenu(null)}>{tool.label}</a>;
    return <button key={selector} type="button" data-command={selector} disabled={tool.disabled} aria-pressed={tool.pressed}
      onClick={event=>{
        if(!visible(tool)||tool.disabled)return;
        const menu=event.currentTarget.closest("details");
        if(menu){setOpenMenu(null);menu.querySelector("summary")?.focus();}
        if(tool.run)tool.run(event);else reveal(tool.element);
        const panel=tool.element.dataset.timelinePanel;
        if(panel)requestAnimationFrame(()=>{
          const target=document.getElementById(panel);
          if(target instanceof HTMLDetailsElement&&target.open)reveal(target);
        });
      }}>{tool.label}</button>;
  }
  return <div ref={content} style={{display:"contents"}} onKeyDown={event=>{
    if(event.key!=="Escape"||!openMenu)return;
    event.preventDefault();event.stopPropagation();setOpenMenu(null);
    content.current?.querySelector<HTMLElement>("details[open] > summary")?.focus();
  }}>
    <div className="workspace-quick-actions">{layout.quick.map(renderTool)}</div>
    <div className="workspace-tool-menus" key={page}>
      {Object.entries(layout.groups).map(([name,selectors])=>{
        const tools=selectors.map(renderTool).filter(Boolean);
        if(!tools.length)return null;
        return <details key={name} open={openMenu===name} onToggle={event=>{
          if(event.currentTarget.open)setOpenMenu(name);
          else setOpenMenu(current=>current===name?null:current);
        }}><summary>{name}</summary><div className="workspace-tool-list">{tools}</div></details>;
      })}
    </div>
  </div>;
}

function ActiveWorkspaceNav({ navigation }: { navigation: WorkspaceNavigation }) {
  const view = useSyncExternalStore(navigation.subscribe, navigation.getView);
  return <WorkspaceNav view={view} onNavigate={navigation.navigate} />;
}

const bar = document.getElementById('workspaceToolbar');
const header = bar?.closest('header');
const nav = document.querySelector<HTMLElement>('.main-nav');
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
if(navigation&&bar&&header){
  bar.hidden=false;
  new ResizeObserver(()=>document.documentElement.style.setProperty('--workspace-header-height',header.offsetHeight+'px')).observe(header);
  createRoot(bar).render(<WorkspaceToolbar navigation={navigation} />);
}
