import { useEffect,useLayoutEffect,useRef,useState } from "react";
import { createStore, useStore } from "zustand";
import { SelectOptions } from "./workspace-options";
import type { SelectOption } from "./workspace-options";

type ChannelValue={number:number;slider:number;label:string};
type ChannelView={
  locked:boolean; canMove:boolean; name:string; trackId:string; options:SelectOption[];
  position:string; bypass:boolean; compressor:boolean; filterType:string; values:Record<string,ChannelValue>;
};
const channel=createStore<ChannelView>(()=>({
  locked:true,canMove:false,name:"选择一条音轨",trackId:"",options:[],
  position:"1",bypass:false,compressor:false,filterType:"off",values:{},
}));
const meter=createStore(()=>({reduction:0}));
export const setChannelView=channel.setState;
export const useChannelView=<T,>(select:(state:ChannelView)=>T)=>useStore(channel,select);

type Field={key:string;label:string;unit:string;step:number;min:number;max:number;log:boolean};
export function ChannelField({field,update,toValue}: {
  field:Field; update:(key:string,value:number,commit?:boolean)=>void; toValue:(key:string,value:string)=>number;
}) {
  const {key,label,unit,step,min,max,log}=field;
  const value=useChannelView(state=>state.values[key]);
  const locked=useChannelView(state=>state.locked);
  const trackId=useChannelView(state=>state.trackId);
  return <label className="channel-field">
    <span>{label}<output data-channel-value={key}>{value?.label}</output></span>
    <input type="range" data-channel-range={key} min={log?0:min} max={log?1000:max} step={log?1:step}
      aria-label={label} disabled={locked} value={value?.slider??(log?0:min)}
      onInput={event=>update(key,toValue(key,event.currentTarget.value))} />
    <span className="channel-precise">
      <ChannelNumber key={trackId} value={String(value?.number??min)} disabled={locked} min={min} max={max} step={step}
        field={key} label={label+"精确值"} commit={input=>{if(input!=="")update(key,Number(input),true);}} />
      <small>{unit}</small>
    </span>
  </label>;
}

function ChannelNumber({value,disabled,min,max,step,field,label,id,commit}: {
  value:string; disabled:boolean; min:number; max?:number; step:number; field?:string; label?:string;
  id?:string; commit?:(value:string)=>void;
}) {
  const [draft,setDraft]=useState<string|null>(null);
  return <input id={id} type="number" min={min} max={max} step={step} disabled={disabled} aria-label={label}
    data-channel-number={field} value={draft??value} onChange={event=>setDraft(event.currentTarget.value)}
    onBlur={event=>{const input=event.currentTarget.value;setDraft(null);if(!disabled)commit?.(input);}}
    onKeyDown={event=>{if(event.key==="Enter")event.currentTarget.blur();}} />;
}

export function ChannelPosition({commit}: {commit?:(value:string)=>void}) {
  const {trackId,position,canMove}=useStore(channel);
  return <ChannelNumber key={trackId} id="trackChannelPosition" value={position} min={1} step={.25} disabled={!canMove} commit={commit} />;
}

export function ChannelToggle({field,change}: {field:"bypass"|"compressor";change?:(value:boolean)=>void}) {
  const {locked}=useStore(channel);
  const checked=useChannelView(state=>state[field]);
  return <input type="checkbox" id={`channel-${field}`} disabled={locked} checked={checked} onChange={event=>change?.(event.currentTarget.checked)} />;
}

export function ChannelFilter({change}: {change?:(value:string)=>void}) {
  const {locked,filterType}=useStore(channel);
  return <select id="channel-filterType" disabled={locked} value={filterType} onChange={event=>change?.(event.currentTarget.value)}>
    <option value="off">关闭</option><option value="lowpass">低通 LPF</option><option value="highpass">高通 HPF</option>
    <option value="bandpass">带通 BPF</option><option value="notch">陷波 NOTCH</option>
  </select>;
}

export function ChannelTrack({select}: {select?:(id:string)=>void}) {
  const {options,trackId}=useStore(channel);
  return <select id="trackChannelSelect" aria-label="当前调音音轨" value={trackId} onChange={event=>select?.(event.currentTarget.value)}>
    <SelectOptions groups={[{options}]} />
  </select>;
}

export function ChannelReset({reset}: {reset?:()=>void}) {
  return <button id="trackChannelReset" data-channel-category="basic" type="button"
    disabled={useChannelView(state=>state.locked)} onClick={reset}>重置通道</button>;
}

export function ChannelName() {
  return <small id="trackChannelName">{useChannelView(state=>state.name)}</small>;
}

export function setChannelReduction(reduction:number) {
  if (meter.getState().reduction!==reduction) meter.setState({reduction});
}

export function ChannelMeter() {
  const reduction=useStore(meter,state=>state.reduction);
  return <output id="trackChannelReduction">压缩衰减 {reduction.toFixed(1)} dB</output>;
}

const disclosure=createStore(()=>({open:true,section:"basic",reveal:0}));
export const setChannelDisclosure=disclosure.setState;
export function useChannelSection() {return useStore(disclosure,state=>state.section);}
export const openChannelDisclosure=()=>disclosure.setState(state=>({open:true,reveal:state.reveal+1}));
export function ChannelDisclosure({children}:React.PropsWithChildren) {
  const open=useStore(disclosure,state=>state.open);
  const reveal=useStore(disclosure,state=>state.reveal);
  const details=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    const portrait=window.matchMedia("(max-width: 620px) and (orientation: portrait)");
    const update=()=>disclosure.setState({open:!portrait.matches});
    update();portrait.addEventListener("change",update);
    return ()=>portrait.removeEventListener("change",update);
  },[]);
  useLayoutEffect(()=>{
    if(reveal)details.current?.scrollIntoView({block:"nearest",behavior:"smooth"});
  },[reveal]);
  return <details id="trackChannelDetails" ref={details} open={open} onToggle={event=>{
    if(event.currentTarget.open!==disclosure.getState().open)disclosure.setState({open:event.currentTarget.open});
  }}>{children}</details>;
}
export function ChannelBody({children}:React.PropsWithChildren) {
  const section=useStore(disclosure,state=>state.section);
  return <div className="track-channel-body" data-channel-section={section}>{children}</div>;
}
