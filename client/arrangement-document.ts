import { createStore } from 'zustand/vanilla';
import type { PianoRollNote,KeyInput } from './piano-roll-core';

type AudioClip={id?:string;audioAssetId?:string;start:number;duration:number;peaks?:number[]};
type Track={id:string;name:string;notes:PianoRollNote[];audioClips?:AudioClip[];volume:number;muted:boolean;solo:boolean};
type Section={name:string;start:number};
type Template={title?:string;keyName?:string;key?:KeyInput;id?:string};
type Arrangement={
  tracks:Track[]; bpm:number; baseBpm:number; duration:number;
  sections:Section[]; templateMeta:Template|null;
};

function record(value:unknown):Record<string,unknown>|null {
  return value!==null&&typeof value==='object'?value as Record<string,unknown>:null;
}

export function normalizeTracks(source:unknown):Track[] {
  if(!Array.isArray(source))return [];
  return source.flatMap((value,index)=>{
    const track=record(value);
    if(!track||!track.id||!Array.isArray(track.notes))return [];
    return [{
      ...track,
      id:track.id as string,
      notes:track.notes as PianoRollNote[],
      name:typeof track.name==='string'&&track.name?track.name:`音轨 ${index+1}`,
      volume:Number.isFinite(Number(track.volume))?Number(track.volume):78,
      muted:Boolean(track.muted),
      solo:Boolean(track.solo),
      audioClips:Array.isArray(track.audioClips)?track.audioClips.flatMap(value=>{
        const clip=record(value);
        return clip?[{...clip,peaks:Array.isArray(clip.peaks)?[...clip.peaks]:[]} as AudioClip]:[];
      }):[],
    }];
  });
}

function readDraft(value:unknown,local:boolean):Arrangement|null {
  const draft=record(value);
  if(!draft||(!Array.isArray(draft.tracks)&&local))return null;
  const bounded=(tempo:number)=>Math.max(50,Math.min(160,tempo));
  const incomingBpm=Number(draft.bpm)||84;
  const bpm=local?bounded(incomingBpm):incomingBpm;
  const base=Number(draft.baseBpm||(local?draft.bpm:84))||bpm;
  const duration=Number(draft.duration)||12;
  return {
    tracks:normalizeTracks(draft.tracks),
    bpm,baseBpm:local?bounded(base):base,duration:local?Math.max(8,duration):duration,
    sections:Array.isArray(draft.sections)?draft.sections:[],
    templateMeta:record(draft.templateMeta) as Template|null,
  };
}

const defaults=():Arrangement=>({tracks:[],bpm:84,baseBpm:84,duration:12,sections:[],templateMeta:null});

export function createArrangementDocument() {
  const store=createStore<Arrangement>(defaults);
  const selection=createStore<{trackId:string|null}>(()=>({trackId:null}));
  // Playback and drag code retain stable note and track references until a replacement is committed.
  const arrangement={...defaults(),isPlaying:false,playhead:0,nodes:[] as AudioNode[],raf:null,endTimer:null};
  for(const key of Object.keys(defaults()) as (keyof Arrangement)[]){
    Object.defineProperty(arrangement,key,{
      enumerable:true,
      get:()=>store.getState()[key],
      set:(value:Arrangement[typeof key])=>store.setState({[key]:value}),
    });
  }
  return {
    arrangement,
    selection,
    restore(value:unknown,local:boolean) {
      const next=readDraft(value,local);
      if(next){store.setState(next,true);selection.setState({trackId:null});}
    },
    snapshot(activeProjectId:string|null,clone:(track:Track)=>Track) {
      const {tracks,...fields}=store.getState();
      return {...fields,tracks:tracks.map(clone),activeProjectId};
    },
    selectTrack(trackId:string|null) {
      if(selection.getState().trackId===trackId)return false;
      if(trackId!==null&&!store.getState().tracks.some(track=>track.id===trackId))return false;
      selection.setState({trackId});
      return true;
    },
    selectedTrack() {
      return store.getState().tracks.find(track=>track.id===selection.getState().trackId);
    },
  };
}

