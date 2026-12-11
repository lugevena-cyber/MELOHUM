import type { ComponentPropsWithoutRef,CSSProperties } from "react";
import { createStore,useStore } from "zustand";

const settings=createStore(()=>({
 scoreTempo:"", tempoHint:"", scoreFont:"kai", scoreFontSize:"100", scoreTitleFont:"", scoreComposerFont:"", scoreLyricistFont:"",
 scoreWritingTitle:"未命名钢琴谱", scoreWritingComposer:"", scoreWritingLyricist:"", scoreWritingExpression:"",
 scoreWritingKey:"7", scoreWritingHand:"right", scoreWritingBeats:"4", scoreWritingUnit:"4", scoreWritingTempo:"96", scoreWritingLength:"4",
 scoreWritingInput:true, scoreInstrument:"piano", scoreRate:"1", scoreLoop:false, scoreTranspose:"0",
 scoreRecognitionType:"auto", scoreAudioBpm:"96", scoreAudioMode:"quick",
}));
export const getScoreSettings=settings.getState;
export const setScoreSettings=settings.setState;
export type ScoreField=keyof ReturnType<typeof getScoreSettings>;

export function ScoreInput({field,change,commit,placeholder,...props}:ComponentPropsWithoutRef<"input">&{
 field:ScoreField;change?:()=>void;commit?:()=>void;
}) {
 const value=useStore(settings,state=>state[field]);
 const hint=useStore(settings,state=>field==="scoreTempo"?state.tempoHint:"");
 return <input {...props} id={props.id??field} value={typeof value==="boolean"?undefined:value}
   checked={typeof value==="boolean"?value:undefined} placeholder={hint||placeholder}
   onChange={event=>{settings.setState({[field]:typeof value==="boolean"?event.currentTarget.checked:event.currentTarget.value});change?.();}}
   onBlur={commit} onKeyDown={event=>{if(event.key==="Enter"&&commit)event.currentTarget.blur();}} />;
}

export function ScoreSelect({field,change,...props}:ComponentPropsWithoutRef<"select">&{field:ScoreField;change?:()=>void}) {
 const value=useStore(settings,state=>String(state[field]));
 return <select {...props} id={field} value={value} onChange={event=>{settings.setState({[field]:event.currentTarget.value});change?.();}} />;
}
const fonts:Record<string,string>={
 kai:'KaiTi, STKaiti, SimSun, "Songti SC", serif',
 song:'SimSun, "Songti SC", "Noto Serif CJK SC", serif',
 sans:'"Microsoft YaHei", "PingFang SC", sans-serif',
};
export function ScoreFontPicker({field}:{field:"scoreFont"|"scoreTitleFont"|"scoreComposerFont"|"scoreLyricistFont"}) {
 return <ScoreSelect field={field} aria-label={{scoreFont:"谱面字体",scoreTitleFont:"谱名字体",scoreComposerFont:"作曲署名字体",scoreLyricistFont:"作词署名字体"}[field]}>
  {field!=="scoreFont"&&<option value="">跟随谱面</option>}<option value="kai">楷体</option><option value="song">宋体</option><option value="sans">黑体</option>
 </ScoreSelect>;
}
function typography({scoreFont,scoreFontSize,scoreTitleFont,scoreComposerFont,scoreLyricistFont}:ReturnType<typeof getScoreSettings>){
 const fontFamily=fonts[scoreFont];
 return {fontFamily,"--notation-font":fontFamily,"--notation-scale":String(Number(scoreFontSize)/100),
  "--score-title-font":fonts[scoreTitleFont]??fontFamily,"--score-composer-font":fonts[scoreComposerFont]??fontFamily,
  "--score-lyricist-font":fonts[scoreLyricistFont]??fontFamily};
}
export function useScoreTypography():CSSProperties {
 return typography(useStore(settings));
}
export function stylePrintedScore(target:HTMLElement){
 const {fontFamily,...variables}=typography(settings.getState());
 target.style.fontFamily=fontFamily;
 for(const [key,value] of Object.entries(variables))target.style.setProperty(key,value);
}
