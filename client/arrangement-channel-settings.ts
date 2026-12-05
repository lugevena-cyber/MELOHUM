export const ranges={highpass:[20,1200,20],filterHz:[20,20000,16000],filterQ:[.1,18,.707],lowGain:[-18,18,0],midGain:[-18,18,0],midHz:[200,6000,1000],midQ:[.3,8,1],highGain:[-18,18,0],threshold:[-60,0,-18],ratio:[1,20,3],attack:[1,100,10],release:[20,1000,120],pan:[-1,1,0],trim:[-18,12,0]} as const;
export const types = ['off','lowpass','highpass','bandpass','notch'] as const;
type FilterType = typeof types[number];
type NumericKey = keyof typeof ranges;
type Settings = Record<NumericKey, number> & {bypass: boolean; compressor: boolean; filterType: FilterType};
const numericKeys = Object.keys(ranges) as NumericKey[];

function isFilter(value: unknown): value is FilterType {
 return typeof value === 'string' && types.some(type => type === value);
}

export function normalize(value?: unknown): Settings {
 const input = value && typeof value === 'object' ? value as Record<string, unknown> : {};
 const values = {} as Record<NumericKey, number>;
 for (const key of numericKeys) {
  const [min,max,initial] = ranges[key];
  const setting = input[key];
  values[key] = typeof setting === 'number' && Number.isFinite(setting) ? Math.max(min,Math.min(max,setting)) : initial;
 }
 return {...values,bypass:input.bypass===true,compressor:input.compressor===true,
  filterType:isFilter(input.filterType)?input.filterType:'off'};
}

export function validate(value: unknown) {
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('通道效果格式不正确');
 for(const [key,setting] of Object.entries(value)){
  if(key==='bypass'||key==='compressor'){
   if(typeof setting!=='boolean')throw new Error('通道开关不正确');
  }else if(key==='filterType'){
   if(!isFilter(setting))throw new Error('滤波类型不正确');
  }else{
   const range=Object.hasOwn(ranges,key)?ranges[key as NumericKey]:undefined;
   if(!range||!Number.isFinite(setting)||setting<range[0]||setting>range[1])throw new Error('通道参数超出范围');
  }
 }
 return normalize(value);
}
export const defaults = normalize();
