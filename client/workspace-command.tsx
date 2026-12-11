import { Children, isValidElement, useLayoutEffect, useRef } from "react";
import type { ComponentPropsWithRef, MouseEvent, ReactNode } from "react";
import { createStore } from "zustand/vanilla";
import { labels,layouts } from "./workspace-toolbar-layout";

type Command = {
  label:string;disabled:boolean;hidden:boolean;pressed?:boolean|"mixed";
  element:HTMLElement; run?:(event:MouseEvent<HTMLButtonElement>)=>void; href?:string;download?:string;
};
const registryKey=Symbol.for("melohum.workspace.commands");
const makeRegistry=()=>createStore<ReadonlyMap<string,Command>>(()=>new Map());
const shared=globalThis as typeof globalThis & {[registryKey]?:ReturnType<typeof makeRegistry>};
export const workspaceCommands=shared[registryKey]??=makeRegistry();
const toolbarSelectors=new Set(Object.values(layouts).flatMap(layout=>[...layout.quick,...Object.values(layout.groups).flat()]));

export function refreshWorkspaceCommands() {
  workspaceCommands.setState(new Map(workspaceCommands.getState()),true);
}

function register(selector:string,command:Command) {
  const next=new Map(workspaceCommands.getState());
  next.set(selector,command);
  workspaceCommands.setState(next,true);
  return ()=>{
    if(workspaceCommands.getState().get(selector)!==command)return;
    const remaining=new Map(workspaceCommands.getState());
    remaining.delete(selector);
    workspaceCommands.setState(remaining,true);
  };
}

function text(children:ReactNode):string {
  return Children.toArray(children).map(child=>{
    if(typeof child==="string"||typeof child==="number")return String(child);
    if(isValidElement<{children?:ReactNode}>(child))return text(child.props.children);
    return "";
  }).join("").trim();
}

type ButtonProps=ComponentPropsWithRef<"button"> & {
  "data-project-filter"?:string;"data-sound-filter"?:string;"data-timeline-panel"?:string;"data-midi-connect"?:string;
};
export function WorkspaceButton({ref,...props}:ButtonProps) {
  const element=useRef<HTMLButtonElement>(null);
  const {id,children,onClick,hidden,disabled}=props;
  const project=props["data-project-filter"], sound=props["data-sound-filter"], panel=props["data-timeline-panel"];
  const pressed=props["aria-pressed"]??props["aria-expanded"];
  const selector=id?"#"+id:project?`[data-project-filter=${project}]`:sound?`[data-sound-filter=${sound}]`:
    panel?`[data-timeline-panel=${panel}]`:props["data-midi-connect"]!==undefined?"#labView [data-midi-connect]":"";
  const label=labels[id??""]??props["aria-label"]??text(children);
  useLayoutEffect(()=>{
    const button=element.current;
    if(!button||!toolbarSelectors.has(selector)||!button.matches(selector))return;
    return register(selector,{element:button,label,hidden:Boolean(hidden),disabled:Boolean(disabled),
      pressed:pressed===undefined?undefined:pressed==="mixed"?"mixed":pressed===true||pressed==="true",
      run(event){
        if(onClick) {
          const forwarded=Object.create(event,{currentTarget:{value:button}});
          onClick(forwarded);
          if(forwarded.defaultPrevented)return;
        }
        if(button.type==="submit")button.form?.requestSubmit(button);
      },
    });
  },[selector,label,hidden,disabled,pressed,onClick]);
  return <button {...props} ref={node=>{
    element.current=node;
    if(typeof ref==="function")return ref(node);
    if(ref)ref.current=node;
  }} />;
}

export function WorkspaceLink(props:ComponentPropsWithRef<"a">) {
  const element=useRef<HTMLAnchorElement>(null);
  const {id,children,href,hidden,download}=props;
  const label=props["aria-label"]??text(children);
  useLayoutEffect(()=>{
    const link=element.current;
    if(!id||!link)return;
    return register("#"+id,{element:link,label,hidden:Boolean(hidden),disabled:!href,href,download:
      typeof download==="string"?download:undefined});
  },[id,label,href,hidden,download]);
  return <a {...props} ref={element} />;
}
