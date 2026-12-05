import {normalize} from './arrangement-channel-settings';
export * as settings from './arrangement-channel-settings';

type Reverb = {reverbWet?: number; reverbSeconds?: number; preDelay?: number};
type MixerTrack = {id: string; volume?: number; channelFx?: unknown; effects?: Reverb; drumEffects?: Record<string, Reverb>};
type Channel = {input: GainNode; context: BaseAudioContext; nodes: ReturnType<typeof createNodes>};
type ReverbBus = {
 trackId: string; pad: string | null; input: GainNode; context: BaseAudioContext;
 dry: GainNode; wet: GainNode; delay: DelayNode; convolver: ConvolverNode;
 nodes: AudioNode[]; seconds?: number;
};

function disconnect(nodes: AudioNode[]) {
 for(const node of nodes)try{node.disconnect();}catch{}
}

function createNodes(context: BaseAudioContext) {
 return {hp:context.createBiquadFilter(),low:context.createBiquadFilter(),mid:context.createBiquadFilter(),high:context.createBiquadFilter(),filter:context.createBiquadFilter(),filterDry:context.createGain(),filterWet:context.createGain(),compressor:context.createDynamicsCompressor(),pan:context.createStereoPanner(),trim:context.createGain(),processed:context.createGain(),bypass:context.createGain(),output:context.createGain(),analyser:context.createAnalyser()};
}

// One stable channel per track. Every MIDI, sampled voice and original recording
// uses this path, so edits also affect voices that are already sounding.
export const arrangementChannels=new Map<string, Channel>();
function smoothChannelParam(param: AudioParam,value: number,context: BaseAudioContext){if(!param)return;param.cancelScheduledValues(context.currentTime);param.setTargetAtTime(value,context.currentTime,.015);}
function updateArrangementChannel(track: MixerTrack,immediate=false){
 const channel=arrangementChannels.get(track.id);if(!channel)return;
 const fx=normalize(track.channelFx),c=channel.context,n=channel.nodes,set=(p: AudioParam,v: number)=>{if(immediate)p.value=v;else smoothChannelParam(p,v,c);};
 set(n.hp.frequency,fx.highpass);set(n.low.gain,fx.lowGain);set(n.mid.frequency,fx.midHz);set(n.mid.Q,fx.midQ);set(n.mid.gain,fx.midGain);set(n.high.gain,fx.highGain);
 n.filter.type=fx.filterType==='off'?'lowpass':fx.filterType;set(n.filter.frequency,Math.min(c.sampleRate*.49,fx.filterHz));set(n.filter.Q,fx.filterQ);set(n.filterDry.gain,fx.filterType==='off'?1:0);set(n.filterWet.gain,fx.filterType==='off'?0:1);
 set(n.compressor.threshold,fx.compressor?fx.threshold:0);set(n.compressor.ratio,fx.compressor?fx.ratio:1);set(n.compressor.knee,6);set(n.compressor.attack,fx.attack/1000);set(n.compressor.release,fx.release/1000);
 set(n.output.gain,Math.max(0,Math.min(1,(typeof track.volume==='number'&&Number.isFinite(track.volume)?track.volume:78)/100)));set(n.pan.pan,fx.pan);set(n.trim.gain,Math.pow(10,fx.trim/20));set(n.processed.gain,fx.bypass?0:1);set(n.bypass.gain,fx.bypass?1:0);
}
export function channelDestination(track: MixerTrack,context: BaseAudioContext){
 let channel=arrangementChannels.get(track.id);if(channel?.context===context)return channel.input;
 if(channel)disconnect([channel.input,...Object.values(channel.nodes)]);
 const input=context.createGain(),nodes=createNodes(context);
 nodes.hp.type='highpass';nodes.hp.Q.value=.707;nodes.low.type='lowshelf';nodes.low.frequency.value=120;nodes.mid.type='peaking';nodes.high.type='highshelf';nodes.high.frequency.value=6000;
 input.connect(nodes.hp);nodes.hp.connect(nodes.low);nodes.low.connect(nodes.mid);nodes.mid.connect(nodes.high);nodes.high.connect(nodes.filterDry);nodes.high.connect(nodes.filter);nodes.filter.connect(nodes.filterWet);nodes.filterDry.connect(nodes.compressor);nodes.filterWet.connect(nodes.compressor);nodes.compressor.connect(nodes.pan);nodes.pan.connect(nodes.trim);nodes.trim.connect(nodes.processed);nodes.processed.connect(nodes.output);input.connect(nodes.bypass);nodes.bypass.connect(nodes.output);nodes.output.connect(context.destination);nodes.analyser.fftSize=1024;nodes.output.connect(nodes.analyser);
 channel={input,context,nodes};arrangementChannels.set(track.id,channel);updateArrangementChannel(track,true);return input;
}

// Track-owned convolution sends. The impulse responses are synthesized locally.
const arrangementEffectBuses = new Map<string, ReverbBus>();
const arrangementImpulseCache = new WeakMap<BaseAudioContext, Map<number, AudioBuffer>>();
function arrangementImpulse(context: BaseAudioContext,seconds: number) {
 let cache=arrangementImpulseCache.get(context);if(!cache){cache=new Map();arrangementImpulseCache.set(context,cache);}
 const duration=Math.round(Math.max(.1,Math.min(4,seconds))*20)/20;
 const saved=cache.get(duration);if(saved)return saved;
 const length=Math.ceil(context.sampleRate*duration),buffer=context.createBuffer(2,length,context.sampleRate);
 for(let channel=0;channel<2;channel++) {const data=buffer.getChannelData(channel);let seed=3413+channel*997;for(let i=0;i<length;i++){seed=(1664525*seed+1013904223)>>>0;const t=i/context.sampleRate;data[i]=(seed/2147483648-1)*Math.exp(-6*t/duration)*(1-Math.exp(-t*180));}}
 const oldest=cache.keys().next().value;if(cache.size>=8&&oldest!==undefined)cache.delete(oldest);cache.set(duration,buffer);return buffer;
}
function updateArrangementReverbBus(bus: ReverbBus,track: MixerTrack,usesPads=true){
 const effect={...track.effects,...(!usesPads||bus.pad===null?undefined:track.drumEffects?.[bus.pad])},c=bus.context;
 const wet=normalize(track.channelFx).bypass?0:Math.max(0,Math.min(.8,Number(effect.reverbWet)||0)),seconds=Math.max(.1,Math.min(4,Number(effect.reverbSeconds)||1.2)),pre=Math.max(0,Math.min(.1,Number(effect.preDelay)||0));
 smoothChannelParam(bus.dry.gain,1-wet*.3,c);smoothChannelParam(bus.wet.gain,wet*.75,c);smoothChannelParam(bus.delay.delayTime,pre,c);
 if(bus.seconds!==seconds){bus.convolver.buffer=arrangementImpulse(c,seconds);bus.seconds=seconds;}
}
export function updateTrackEffectsLive(track: MixerTrack,usesPads: boolean){
 updateArrangementChannel(track);
 for(const bus of arrangementEffectBuses.values()){
  if(bus.trackId===track.id)updateArrangementReverbBus(bus,track,usesPads);
 }
}
export function destination(track: MixerTrack,pad: string | null,context: BaseAudioContext) {
 const activePad=pad!==null&&track.drumEffects?.[pad]?pad:null;
 const key=track.id+':'+(activePad??'main'),cached=arrangementEffectBuses.get(key);
 if(cached?.context===context){updateArrangementReverbBus(cached,track);return cached.input;}
 if(cached)disconnect(cached.nodes);
 const destination=channelDestination(track,context),input=context.createGain(),dry=context.createGain(),wet=context.createGain(),delay=context.createDelay(.15),convolver=context.createConvolver(),filter=context.createBiquadFilter();
 input.gain.value=1;wet.gain.value=0;filter.type='lowpass';filter.frequency.value=5200;convolver.normalize=true;
 input.connect(dry);dry.connect(destination);input.connect(delay);delay.connect(convolver);convolver.connect(filter);filter.connect(wet);wet.connect(destination);
 const bus: ReverbBus={trackId:track.id,pad:activePad,input,context,dry,wet,delay,convolver,nodes:[input,dry,wet,delay,convolver,filter]};arrangementEffectBuses.set(key,bus);updateArrangementReverbBus(bus,track);return input;
}
export function disposeArrangementEffects() {
 for(const bus of arrangementEffectBuses.values())disconnect(bus.nodes);
 arrangementEffectBuses.clear();
 for(const channel of arrangementChannels.values())disconnect([channel.input,...Object.values(channel.nodes)]);
 arrangementChannels.clear();
}
