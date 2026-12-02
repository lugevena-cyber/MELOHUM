(function(root){
 function regions(notes,clips,bar,scale,drafts=[]){
  const tags=new Map(),groups=[],loose=[];
  notes.forEach((note,index)=>{
   const entry={note,index};
   const id=note.timelineRegion||drafts.find(draft=>note.start>=draft.start&&note.start<draft.start+draft.duration)?.id;
   if(!id){loose.push(entry);return;}
   if(!tags.has(id))tags.set(id,[]);
   tags.get(id).push(entry);
  });
  loose.sort((a,b)=>a.note.start-b.note.start);
  let group,lastEnd=-Infinity;
  for(const entry of loose){
   if(!group||entry.note.start-lastEnd>=2*bar-.0001){
    group=[];groups.push(group);lastEnd=-Infinity;
   }
   group.push(entry);
   lastEnd=Math.max(lastEnd,entry.note.start+entry.note.duration);
  }
  const midi=[...groups.map(entries=>[null,entries]),...tags].map(([id,entries])=>{
   const start=Math.min(...entries.map(({note})=>note.start));
   const end=Math.max(...entries.map(({note})=>note.start+note.duration));
   return {kind:'midi',id,start,end,indices:entries.map(entry=>entry.index)};
  });
  const audio=clips.map((clip,index)=>({kind:'audio',start:clip.start,end:clip.start+clip.duration/scale,index}));
  const empty=drafts.filter(draft=>!tags.has(draft.id)).map(draft=>({kind:'empty',id:draft.id,start:draft.start,end:draft.start+draft.duration}));
  return [...midi,...audio,...empty].sort((a,b)=>a.start-b.start||a.kind.localeCompare(b.kind));
 }

 function move(content,region,delta,regionId){
  delta=Math.max(-region.start,Math.min(7200-region.end,delta));
  if(Math.abs(delta)<.000001)return content;
  const shift=entry=>({...entry,start:Math.max(0,entry.start+delta)});
  if(region.kind==='audio')return {...content,audioClips:content.audioClips.map((clip,index)=>index===region.index?shift(clip):clip)};
  const midiDrafts=(content.midiDrafts||[]).map(draft=>draft.id===region.id?shift(draft):draft);
  if(region.kind==='empty')return {...content,midiDrafts};
  const ids=new Set(region.indices);
  return {...content,midiDrafts,notes:content.notes.map((note,index)=>ids.has(index)?{...shift(note),timelineRegion:region.id||regionId}:note)};
 }

 function split(content,region,at,scale,leftId,rightId){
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
   const make=(id,start,end)=>({id,start,duration:end-start});
   const midiDrafts=content.midiDrafts.flatMap(draft=>draft.id===region.id?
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
 function visiblePeaks(clip){
  const peaks=clip.peaks||[];
  if(!clip.timelinePeakDuration)return peaks;
  const start=((clip.offset||0)-clip.timelinePeakStart)*peaks.length/clip.timelinePeakDuration;
  const length=clip.duration*peaks.length/clip.timelinePeakDuration;
  return peaks.slice(Math.max(0,Math.floor(start)),Math.ceil(start+length));
 }
 function repeat(content,region,count,bar,scale,limit,nextId){
  const span=region.kind==='audio'?region.end-region.start:
   Math.ceil((region.end-region.start-.00001)/bar)*bar;
  if(span<=0||!Number.isInteger(count)||count<1||count>32)return content;
  const audio=region.kind==='audio'?content.audioClips[region.index]:null;
  const original=audio?[]:region.indices.map(index=>content.notes[index]);
  const notes=[],audioClips=[];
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
 function trim(content,region,edge,delta,scale,regionId){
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
  const indices=new Set(region.indices);
  const notes=content.notes.flatMap((note,index)=>{
   if(!indices.has(index))return [note];
   const onset=Math.max(start,note.start),release=Math.min(end,note.start+note.duration);
   return release>onset?[{...note,start:onset,duration:release-onset,timelineRegion:region.id||regionId}]:[];
  });
  return {...content,notes,midiDrafts};
 }
 function remove(content,region){
  if(region.kind==='audio')return {...content,audioClips:content.audioClips.filter((_,index)=>index!==region.index)};
  const indices=new Set(region.indices);
  return {...content,notes:content.notes.filter((_,index)=>!indices.has(index)),
   midiDrafts:(content.midiDrafts||[]).filter(draft=>draft.id!==region.id)};
 }
 const api={regions,move,split,repeat,visiblePeaks,remove,trim};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.MeldTimelineRegions=api;
})(globalThis);
