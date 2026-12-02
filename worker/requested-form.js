import {MAX_SONG_BARS} from './song-score.js';

export function requestedForm(message) {
 const sectionPattern=/(\d+)\s*小节\s*(预副歌|前奏|主歌|副歌|前副歌|间奏|桥段|尾奏|尾声|主题|结尾|过门|高潮|drop)/gi;
 const entries=[...message.matchAll(sectionPattern)];
 const matchedPositions=new Set(entries.map(match=>match.index));
 const total=[...message.matchAll(/(\d+)\s*(?:小节|bars?\b)/gi)].find(match=>!matchedPositions.has(match.index));
 const tempo=Number((/([0-9]+(?:\.[0-9]+)?)\s*bpm\b/i.exec(message)||/(?:速度|每分钟|BPM)\s*[:：]?\s*(\d+(?:\.\d+)?)/i.exec(message))?.[1])||null;
 const keyMatch=/(?:^|[^A-Za-z])([A-G])\s*([#♯b♭]?)\s*(大调|小调|major\b|minor\b)/i.exec(message);
 const naturals={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
 const key=keyMatch?{tonic:(naturals[keyMatch[1].toUpperCase()]+12+('#♯'.includes(keyMatch[2])&&keyMatch[2]?1:'b♭'.includes(keyMatch[2])&&keyMatch[2]?-1:0))%12,mode:/小调|minor/i.test(keyMatch[3])?'minor':'major'}:null;
 let bars=total ? Number(total[1]) : null;
 const sections=entries.map(([,length,name])=>({name,bars:Number(length)}));
 const sum=sections.reduce((n,section)=>n+section.bars,0);
 if(sections.length<3||sections.length>12||sections.some(section=>section.bars<1||section.bars>64))return {bars,tempo,key};
 bars ??= sum;
 if(bars<16||bars>MAX_SONG_BARS)return {bars,tempo,key};
 let difference=bars-sum;
 if(difference<0){
  // Keep the main song sections intact where possible and shorten transitions.
  const transitions=sections.filter(section=>/间奏|过门|尾奏|尾声|结尾/.test(section.name));
  while(difference<0&&transitions.some(section=>section.bars>1)){
   for(const section of transitions)if(difference<0&&section.bars>1){section.bars--;difference++;}
  }
  while(difference<0){
   const longest=sections.reduce((a,b)=>a.bars>=b.bars?a:b);
   longest.bars--;difference++;
  }
 }else if(difference>0){
  const ending=sections.at(-1);
  if(ending.bars+difference>64)return {bars,tempo,key};
  ending.bars+=difference;
 }
 let firstBar=0;
 for(const section of sections){section.firstBar=firstBar;firstBar+=section.bars;}
 const adjustment=sum!==bars ? '段落原合计 '+sum+' 小节，按总长 '+bars+' 小节分配为 '+sections.map(section=>section.name+' '+section.bars).join('、')+'。' : null;
 return {bars,tempo,key,sections,adjustment};
}

