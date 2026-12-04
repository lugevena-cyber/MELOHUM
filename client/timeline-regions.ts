type Timed = { start: number; duration: number };
type Note = Timed & { timelineRegion?: string };
type Clip = Timed & {
 id: string;
 offset?: number;
 peaks?: number[];
 timelinePeakStart?: number;
 timelinePeakDuration?: number;
};
type Draft = Timed & { id: string };
type Span = { start: number; end: number };
type MidiRegion = Span & { kind: 'midi'; id: string | null; indices: number[] };
type AudioRegion = Span & { kind: 'audio'; index: number };
type EmptyRegion = Span & { kind: 'empty'; id: string };
type Region = MidiRegion | AudioRegion | EmptyRegion;
type Content<N extends Note, C extends Clip> = { notes: N[]; audioClips: C[]; midiDrafts?: Draft[] };

export function regions(notes: Note[], clips: Clip[], bar: number, scale: number, drafts: Draft[] = []): Region[]{
 type Entry = {note: Note; index: number};
 const tags = new Map<string, Entry[]>(), groups: Entry[][] = [], loose: Entry[] = [];
 notes.forEach((note,index)=>{
  const entry={note,index};
  const id=note.timelineRegion||drafts.find(draft=>note.start>=draft.start&&note.start<draft.start+draft.duration)?.id;
  if(!id){loose.push(entry);return;}
  const tagged = tags.get(id);
  if (tagged) tagged.push(entry);
  else tags.set(id, [entry]);
 });
 loose.sort((a,b)=>a.note.start-b.note.start);
 let group: Entry[] | undefined, lastEnd = -Infinity;
 for(const entry of loose){
  if(!group||entry.note.start-lastEnd>=2*bar-.0001){
   group=[];groups.push(group);lastEnd=-Infinity;
  }
  group.push(entry);
  lastEnd=Math.max(lastEnd,entry.note.start+entry.note.duration);
 }
 const entries: ReadonlyArray<readonly [string | null, Entry[]]> = [...groups.map(group => [null, group] as const), ...tags];
 const midi = entries.map<MidiRegion>(([id, entries]) => {
  const start=Math.min(...entries.map(({note})=>note.start));
  const end=Math.max(...entries.map(({note})=>note.start+note.duration));
  return {kind:'midi',id,start,end,indices:entries.map(entry=>entry.index)};
 });
 const audio=clips.map<AudioRegion>((clip,index)=>({kind:'audio',start:clip.start,end:clip.start+clip.duration/scale,index}));
 const empty=drafts.filter(draft=>!tags.has(draft.id)).map<EmptyRegion>(draft=>({kind:'empty',id:draft.id,start:draft.start,end:draft.start+draft.duration}));
 return [...midi,...audio,...empty].sort((a,b)=>a.start-b.start||a.kind.localeCompare(b.kind));
}

export function move<N extends Note, C extends Clip>(content: Content<N, C>, region: Region, delta: number, regionId: string): Content<N, C>{
 delta=Math.max(-region.start,Math.min(7200-region.end,delta));
 if(Math.abs(delta)<.000001)return content;
 const shift=<T extends Timed>(entry: T) =>({...entry,start:Math.max(0,entry.start+delta)});
 if(region.kind==='audio')return {...content,audioClips:content.audioClips.map((clip,index)=>index===region.index?shift(clip):clip)};
 const midiDrafts=(content.midiDrafts||[]).map(draft=>draft.id===region.id?shift(draft):draft);
 if(region.kind==='empty')return {...content,midiDrafts};
 const ids=new Set(region.indices);
 return {...content,midiDrafts,notes:content.notes.map((note,index)=>ids.has(index)?{...shift(note),timelineRegion:region.id||regionId}:note)};
}

export function split<N extends Note, C extends Clip>(content: Content<N, C>, region: Region, at: number, scale: number, leftId: string, rightId: string): Content<N, C> | null{
 if(at<=region.start+.01||at>=region.end-.01)return null;
 if(region.kind==='audio'){
  const clip=content.audioClips[region.index],length=(at-clip.start)*scale;
  const offset=clip.offset||0;
  const peakWindow={timelinePeakStart:clip.timelinePeakStart??offset,timelinePeakDuration:clip.timelinePeakDuration??clip.duration};
  const left={...clip,...peakWindow,duration:length};
  const right={...clip,...peakWindow,id:rightId,start:at,offset:offset+length,duration:clip.duration-length};
  return {...content,audioClips:content.audioClips.flatMap((item,index)=>index===region.index?[left,right]:[item])};
 }
 if(region.kind==='empty'){
  const make=(id: string,start: number,end: number)=>({id,start,duration:end-start});
  const midiDrafts=(content.midiDrafts ?? []).flatMap(draft=>draft.id===region.id?
   [make(leftId,region.start,at),make(rightId,at,region.end)]:[draft]);
  return {...content,midiDrafts};
 }
 const before=region.indices.filter(index=>content.notes[index].start<at);
 const after=region.indices.filter(index=>content.notes[index].start>=at);
 if(!before.length||!after.length)return null;
 const left=new Set(before),right=new Set(after);
 return {...content,midiDrafts:(content.midiDrafts||[]).filter(draft=>draft.id!==region.id),notes:content.notes.map((note,index)=>{
  if(left.has(index))return {...note,timelineRegion:leftId};
  if(right.has(index))return {...note,timelineRegion:rightId};
  return note;
 })};
}
export function visiblePeaks(clip: Clip){
 const peaks=clip.peaks||[];
 if(!clip.timelinePeakDuration || clip.timelinePeakStart === undefined)return peaks;
 const start=((clip.offset||0)-clip.timelinePeakStart)*peaks.length/clip.timelinePeakDuration;
 const length=clip.duration*peaks.length/clip.timelinePeakDuration;
 return peaks.slice(Math.max(0,Math.floor(start)),Math.ceil(start+length));
}
export function repeat<N extends Note, C extends Clip>(content: Content<N, C>, region: MidiRegion | AudioRegion, count: number, bar: number, scale: number, limit: number, nextId: () => string): Content<N, C>{
 const span=region.kind==='audio'?region.end-region.start:
  Math.ceil((region.end-region.start-.00001)/bar)*bar;
 if(span<=0||!Number.isInteger(count)||count<1||count>32)return content;
 const audio=region.kind==='audio'?content.audioClips[region.index]:null;
 const original=region.kind==='midi'?region.indices.map(index=>content.notes[index]):[];
 const notes: N[] = [], audioClips: C[] = [];
 for(let pass=1;pass<=count;pass++){
  const shift=span*pass,start=region.start+shift;
  if(start>=limit-.01)break;
  if(audio){
   audioClips.push({...audio,id:nextId(),start,duration:Math.min(audio.duration,(limit-start)*scale)});
   continue;
  }
  const id=nextId();
  for(const note of original){
   const at=note.start+shift;
   if(at>=limit-.01)continue;
   notes.push({...note,start:at,duration:Math.min(note.duration,limit-at),timelineRegion:id});
  }
 }
 return audioClips.length?{...content,audioClips:[...content.audioClips,...audioClips]}:
  notes.length?{...content,notes:[...content.notes,...notes]}:content;
}
export function trim<N extends Note, C extends Clip>(content: Content<N, C>, region: Region, edge: 'start' | 'end', delta: number, scale: number, regionId: string): Content<N, C>{
 const start=edge==='start'?Math.max(region.start,Math.min(region.end-.03,region.start+delta)):region.start;
 const end=edge==='end'?Math.min(region.end,Math.max(region.start+.03,region.end+delta)):region.end;
 if(start===region.start&&end===region.end)return content;
 if(region.kind==='audio'){
  const audioClips=content.audioClips.map((clip,index)=>index!==region.index?clip:{
   ...clip,start,duration:(end-start)*scale,offset:(clip.offset||0)+(start-region.start)*scale,
   timelinePeakStart:clip.timelinePeakStart??(clip.offset||0),
   timelinePeakDuration:clip.timelinePeakDuration??clip.duration
  });
  return {...content,audioClips};
 }
 const midiDrafts=(content.midiDrafts||[]).map(draft=>draft.id===region.id?{...draft,start,duration:end-start}:draft);
 const indices=new Set(region.kind==='midi'?region.indices:[]);
 const notes=content.notes.flatMap((note,index)=>{
  if(!indices.has(index))return [note];
  const onset=Math.max(start,note.start),release=Math.min(end,note.start+note.duration);
  return release>onset?[{...note,start:onset,duration:release-onset,timelineRegion:region.id||regionId}]:[];
 });
 return {...content,notes,midiDrafts};
}
export function remove<N extends Note, C extends Clip>(content: Content<N, C>, region: Region): Content<N, C>{
 if(region.kind==='audio')return {...content,audioClips:content.audioClips.filter((_,index)=>index!==region.index)};
 const indices=new Set(region.kind==='midi'?region.indices:[]);
 return {...content,notes:content.notes.filter((_,index)=>!indices.has(index)),
  midiDrafts:(content.midiDrafts||[]).filter(draft=>draft.id!==region.id)};
}
