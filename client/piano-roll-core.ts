export type PianoRollNote = {
 midi: number;
 start: number;
 duration: number;
 slideMidi?: number;
 originalMidi?: number;
 confidence?: number;
 manualEdited?: boolean;
 category?: string;
 name?: string;
};

export type KeyInput = { tonic?: unknown; mode?: unknown };
export type NoteGeometry = { width: number; height: number; duration: number; high: number; low: number };
type ScaleMode = keyof typeof modes;
type MoveOptions = {
 resize?: boolean; maxTime?: number; grid?: number; lanes?: readonly number[] | null;
 pitchMoved?: boolean; minMidi?: number; maxMidi?: number;
};
type SlideVoice = {
 detune?: Pick<AudioParam, 'value' | 'setValueAtTime' | 'linearRampToValueAtTime'>;
 buffer?: unknown;
 meldBaseDetune?: number;
 frequency?: Pick<AudioParam, 'value'>;
};
const seventhChords: Readonly<Record<string, string>> = {
 '4-7-11':'maj7', '4-7-10':'7', '3-7-10':'m7', '3-6-10':'m7♭5',
};
export function isMidi(value: unknown): value is number {
 return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 127;
}

const modes={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],chromatic:[0,1,2,3,4,5,6,7,8,9,10,11]};
export const names=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
export const clamp=(v: number,min: number,max: number)=>Math.max(min,Math.min(max,v));
export function key(value?: KeyInput | null) {
 const mode = value?.mode;
 return {tonic: ((Math.round(Number(value?.tonic)||0)%12)+12)%12,
  mode: typeof mode === 'string' && Object.hasOwn(modes, mode) ? mode as ScaleMode : 'major' as const};
}
export function inScale(midi: number,value?: KeyInput | null){const k=key(value);return modes[k.mode].includes(((Math.round(midi)-k.tonic)%12+12)%12);}
export function snapPitch(value: number,scale?: KeyInput | null,direction=0,min=0,max=127){const raw=clamp(value,min,max);let best=min,distance=Infinity;for(let n=min;n<=max;n++)if(inScale(n,scale)){const d=Math.abs(n-raw);if(d<distance-1e-9||Math.abs(d-distance)<1e-9&&(direction>0?n>best:n<best)){distance=d;best=n;}}return best;}
export function label(midi: number){return names[((Math.round(midi)%12)+12)%12]+(Math.floor(Math.round(midi)/12)-1);}
export function moveNote<N extends PianoRollNote>(original: N,dx: number,dy: number,g: NoteGeometry,scale?: KeyInput | null,options: MoveOptions = {}): N{
 const next={...original},limit=options.maxTime||7200;
 const grid = options.grid ?? 0;
 const time=(value: number)=>grid>0?Math.round(value/grid)*grid:value;
 if(options.resize)next.duration=clamp(time(original.duration+dx/g.width*g.duration),.01,Math.max(.01,limit-original.start));
 else{
  next.start=dx===0?original.start:clamp(time(original.start+dx/g.width*g.duration),0,Math.max(0,limit-original.duration));
  if(dy!==0||options.pitchMoved){const raw=original.midi-dy/g.height*(g.high-g.low);next.midi=options.lanes?options.lanes.reduce((best,n)=>Math.abs(n-raw)<Math.abs(best-raw)?n:best):snapPitch(raw,scale,-Math.sign(dy),options.minMidi??0,options.maxMidi??127);}
 }
 if(next.start!==original.start||next.duration!==original.duration||next.midi!==original.midi)next.manualEdited=true;if(next.midi!==original.midi)next.originalMidi??=original.midi;return next;
}
export function slideOffsets(note: Pick<PianoRollNote, 'midi' | 'slideMidi'>,progress=0){
 if(!isMidi(note.slideMidi)||note.slideMidi===note.midi)return null;
 const end=(note.slideMidi-note.midi)*100;
 return {start:end*clamp(progress,0,1),end};
}
export function applySlide(sources: readonly SlideVoice[],note: Pick<PianoRollNote, 'midi' | 'slideMidi'>,when: number,duration: number,progress=0){
 const offsets=slideOffsets(note,progress);
 if(!offsets)return;
 for(const source of sources){
  if(!source.detune||(!source.buffer&&source.meldBaseDetune===undefined&&!((source.frequency?.value ?? 0)>20)))continue;
  const base=source.meldBaseDetune??source.detune.value;
  source.detune.setValueAtTime(base+offsets.start,when);
  source.detune.linearRampToValueAtTime(base+offsets.end,when+duration);
 }
}
export function harmonyData(value?: KeyInput | null){
 const {tonic,mode}=key(value);
 if(mode==='chromatic')return null;
 const letters='CDEFGAB',natural=[0,2,4,5,7,9,11],scale=modes[mode];
 const first=letters.indexOf(names[tonic][0]);
 const pitches=scale.map((step,index)=>{
  const letter=(first+index)%7;
  const accidental=((tonic+step-natural[letter]+18)%12)-6;
  return letters[letter]+(accidental<0?'♭'.repeat(-accidental):'♯'.repeat(accidental));
 });
 const degrees=['I','II','III','IV','V','VI','VII'];
 const chords=scale.map((step,index)=>{
  const interval=(n: number)=>(scale[(index+n)%7]-step+12)%12;
  const shape=`${interval(2)}-${interval(4)}-${interval(6)}`;
  const suffix=seventhChords[shape];
  const degree=interval(2)===3?degrees[index].toLowerCase():degrees[index];
  return `${degree}${suffix==='m7'?'7':suffix==='m7♭5'?'ø7':suffix} ${pitches[index]}${suffix}`;
 });
 return {tonic,mode,scale,pitches,chords};
}
export function harmonyReference(value?: KeyInput | null){
 const data=harmonyData(value);
 if(!data)return '';
 const {mode,pitches,chords}=data;
 const progression=mode==='major'?[1,4,0,5]:mode==='minor'?[0,5,2,6]:[0,3,0,6];
 return `${pitches[0]} ${{major:'自然大调',minor:'自然小调',dorian:'多利亚'}[mode]} · ${pitches.join(' ')}\n和弦进行 · ${progression.map(index=>chords[index]).join(' → ')}`;
}
export function harmonyAt(data: ReturnType<typeof harmonyData>,midi: number){
 const degree=data ? data.scale.indexOf((midi-data.tonic+120)%12) : -1;
 if(!data || degree<0)return {note:label(midi),chord:'',symbol:''};
 const pitch=data.pitches[degree];
 const octave=Math.floor(midi/12)-1+(pitch.startsWith('C♭')?1:/^B♯/.test(pitch)?-1:0);
 const chord=data.chords[degree];
 return {note:pitch+octave,chord,symbol:chord.split(' ')[1]};
}
export function renderHarmonyReference(element: HTMLElement,scale?: KeyInput | null){
 const reference=harmonyReference(scale);
 element.textContent=reference;
 element.hidden=!reference;
}
