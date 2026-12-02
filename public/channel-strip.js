const trackChannelUI={timer:null,editing:null,ready:false};
const CHANNEL_GROUPS=[
 ['滤波 / FILTER',[['highpass','低切','Hz',1],['filterHz','截止频率','Hz',1],['filterQ','共振 Q','',.1]], 'eq'],
 ['三段均衡 / EQ',[['lowGain','低频 · 120 Hz','dB',.5],['midHz','中频中心','Hz',10],['midQ','中频带宽 Q','',.1],['midGain','中频增益','dB',.5],['highGain','高频 · 6 kHz','dB',.5]], 'eq'],
 ['压缩 / COMPRESSOR',[['threshold','阈值','dB',1],['ratio','压缩比',':1',.1],['attack','起音','ms',1],['release','释放','ms',5]], 'compressor'],
 ['声场 / OUTPUT',[['pan','声像','',.01],['trim','输出增益','dB',.5],['reverbWet','混响发送','%',1],['reverbSeconds','混响长度','s',.1]], 'basic']
];
function trackChannelTrack(){return selectedArrangementTrack()||selectedPerformanceTrack();}
function channelRange(key){return key==='reverbWet'?[0,80,0]:key==='reverbSeconds'?[.1,4,1.2]:MeldChannelCore.ranges[key];}
function channelIsLog(key){return ['highpass','filterHz','midHz'].includes(key);}
function channelSliderValue(key,value){const[min,max]=channelRange(key);return channelIsLog(key)?Math.round(Math.log(value/min)/Math.log(max/min)*1000):value;}
function channelFieldValue(key,value){const[min,max]=channelRange(key);return channelIsLog(key)?min*Math.pow(max/min,Number(value)/1000):Number(value);}
function flushTrackChannelSave(){window.clearTimeout(trackChannelUI.timer);if(trackChannelUI.timer!==null){trackChannelUI.timer=null;persistArrangement();}}
function scheduleTrackChannelSave(){window.clearTimeout(trackChannelUI.timer);trackChannelUI.timer=window.setTimeout(()=>{trackChannelUI.timer=null;persistArrangement();},180);}
function channelDisplay(key,value){if(key==='pan')return Math.abs(value)<.01?'中央':`${value<0?'左':'右'} ${Math.round(Math.abs(value)*100)}`;if(key==='reverbWet')return `${Math.round(value)}%`;if(key.endsWith('Hz')||key==='highpass')return value>=1000?`${(value/1000).toFixed(2)} kHz`:`${Math.round(value)} Hz`;if(key==='ratio')return `${value.toFixed(1)}:1`;if(key==='filterQ'||key==='midQ')return value.toFixed(2);if(key==='reverbSeconds')return `${value.toFixed(1)} s`;return `${value.toFixed(value%1?1:0)}${['attack','release'].includes(key)?' ms':' dB'}`;}
function renderTrackChannelStrip(){
 const panel=document.getElementById('trackChannelPanel');if(!panel||!trackChannelUI.ready)return;
 const track=trackChannelTrack(),select=document.getElementById('trackChannelSelect');select.innerHTML=arrangement.tracks.map((t,i)=>`<option value="${escapeHtml(t.id)}">${i+1} · ${escapeHtml(t.name)}</option>`).join('');select.value=track?.id||'';
 document.getElementById('trackChannelName').textContent=track?`${track.name} · ${track.sourceStem&&!track.notes.length?'分离音频':track.instrumentName||getInstrumentDefinition(track.instrument).name}`:'选择一条音轨';
 const locked=!track||Boolean(performanceInput.preparing),fx=MeldChannelCore.normalize(track?.channelFx);
 for(const key of ['bypass','compressor']){const el=document.getElementById('channel-'+key);el.checked=fx[key];el.disabled=locked;}
 const filter=document.getElementById('channel-filterType');filter.value=fx.filterType;filter.disabled=locked;
 for(const group of CHANNEL_GROUPS)for(const[key]of group[1]){const value=key==='reverbWet'?Math.round((track?.effects?.reverbWet||0)*100):key==='reverbSeconds'?(track?.effects?.reverbSeconds||1.2):fx[key];const range=document.querySelector(`[data-channel-range="${key}"]`),number=document.querySelector(`[data-channel-number="${key}"]`);if(document.activeElement!==range)range.value=channelSliderValue(key,value);if(document.activeElement!==number)number.value=Number(value.toFixed(3));range.disabled=number.disabled=locked;document.querySelector(`[data-channel-value="${key}"]`).textContent=channelDisplay(key,value);}
 document.getElementById('trackChannelReset').disabled=locked;document.getElementById('trackChannelPosition').disabled=locked||!MeldMaterialCore.hasContent(track);document.getElementById('trackChannelPosition').value=track?(1+trackContentStart(track)*arrangement.baseBpm/60).toFixed(2):'1';
 updateTrackChannelMeter();
}
function updateTrackChannelMeter(){const out=document.getElementById('trackChannelReduction');if(!out)return;const track=trackChannelTrack(),bus=track?arrangementChannels.get(track.id):null;out.textContent=bus&&track.channelFx?.compressor&&!track.channelFx?.bypass?`压缩衰减 ${Math.abs(Number(bus.nodes.compressor.reduction)||0).toFixed(1)} dB`:'压缩衰减 0.0 dB';}
function changeTrackChannelField(key,value,final=false){
 const track=trackChannelTrack();if(!track||performanceInput.preparing)return;
 if(key==='filterType'||key==='compressor'||key==='bypass'){track.channelFx=MeldChannelCore.normalize({...track.channelFx,[key]:value});}
 else if(channelRange(key)){const[min,max]=channelRange(key),v=Math.max(min,Math.min(max,Number(value)));if(!Number.isFinite(v))return;if(key==='reverbWet'||key==='reverbSeconds'){track.effects={...track.effects,[key]:key==='reverbWet'?v/100:v};}else track.channelFx=MeldChannelCore.normalize({...track.channelFx,[key]:v});}
 updateTrackEffectsLive(track);renderTrackChannelStrip();if(final){window.clearTimeout(trackChannelUI.timer);trackChannelUI.timer=null;persistArrangement();}else scheduleTrackChannelSave();
}
function setupTrackChannelStrip(){
 const container=document.getElementById('trackChannelGroups');trackChannelUI.ready=true;
 const details=document.getElementById('trackChannelDetails');
 const body=container.closest('.track-channel-body');
 const pages=Array.from(body.querySelectorAll('[data-channel-page]'));
 setupChannelVisuals(body,details);
 const portrait=window.matchMedia('(max-width: 620px) and (orientation: portrait)');
 const syncDisclosure=()=>{details.open=!portrait.matches;};
 syncDisclosure();
 portrait.addEventListener('change',syncDisclosure);
 for(const button of pages)button.addEventListener('click',()=>{
  body.dataset.channelSection=button.dataset.channelPage;
  for(const page of pages)page.setAttribute('aria-pressed',String(page===button));
 });
 container.innerHTML=CHANNEL_GROUPS.map(([title,fields,section])=>`<fieldset data-channel-category="${section}"><legend>${title}</legend>${fields.map(([key,label,unit,step])=>{const[min,max]=channelRange(key),log=channelIsLog(key);return `<label class="channel-field"><span>${label}<output data-channel-value="${key}"></output></span><input type="range" data-channel-range="${key}" min="${log?0:min}" max="${log?1000:max}" step="${log?1:step}" aria-label="${label}"/><span class="channel-precise"><input type="number" data-channel-number="${key}" min="${min}" max="${max}" step="${step}" aria-label="${label}精确值"/><small>${unit}</small></span></label>`;}).join('')}</fieldset>`).join('');
 container.addEventListener('input',event=>{const range=event.target.closest('[data-channel-range]');if(range)changeTrackChannelField(range.dataset.channelRange,channelFieldValue(range.dataset.channelRange,range.value));});
 container.addEventListener('change',event=>{const range=event.target.closest('[data-channel-range]'),number=event.target.closest('[data-channel-number]');if(range)changeTrackChannelField(range.dataset.channelRange,channelFieldValue(range.dataset.channelRange,range.value),true);if(number&&number.value!=='')changeTrackChannelField(number.dataset.channelNumber,Number(number.value),true);});
 for(const key of ['bypass','compressor','filterType'])document.getElementById('channel-'+key).addEventListener('change',event=>changeTrackChannelField(key,event.target.type==='checkbox'?event.target.checked:event.target.value,true));
 document.getElementById('trackChannelSelect').addEventListener('change',event=>{flushTrackChannelSave();selectArrangementTrack(event.target.value);});
 document.getElementById('trackChannelReset').addEventListener('click',()=>{const track=trackChannelTrack();if(!track)return;track.channelFx=MeldChannelCore.normalize();track.effects={...track.effects,reverbWet:0,reverbSeconds:1.2};updateTrackEffectsLive(track);persistArrangement();renderTrackChannelStrip();});
 document.getElementById('trackChannelPosition').addEventListener('change',event=>{const track=trackChannelTrack();if(track&&event.target.value!=='')moveTrackContentTo(track.id,(Math.max(1,Number(event.target.value))-1)*60/arrangement.baseBpm);});
 els.arrangementTrackHeaders.addEventListener('click',event=>{if(event.target.closest('[data-track-fx]')){document.getElementById('trackChannelDetails').open=true;document.getElementById('trackChannelPanel').scrollIntoView({block:'nearest',behavior:'smooth'});}});
 window.addEventListener('beforeunload',flushTrackChannelSave);
}

// Display the selected channel only, with measurement taps off the audio path.
function setupChannelVisuals(body, details) {
 const response=document.getElementById('channelEqResponse'), waveform=document.getElementById('channelWaveform');
 const responseContext=response.getContext('2d'), waveContext=waveform.getContext('2d');
 const frequencies=Float32Array.from({length:220},(_,i)=>20*1000**(i/219));
 const magnitude=new Float32Array(frequencies.length), phase=new Float32Array(frequencies.length), gainDb=new Float32Array(frequencies.length);
 const signal=new Float32Array(1024);
 let frame=0, last=0;

 function paint(ctx, values, yOf, color, line) {
  const {width,height}=ctx.canvas;
  const left=30,right=width-14,top=10,bottom=height-22;
  ctx.clearRect(0,0,width,height);
  ctx.strokeStyle=line;
  ctx.beginPath();ctx.moveTo(left,(top+bottom)/2);ctx.lineTo(right,(top+bottom)/2);ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<values.length;i++) {
   const x=left+i*(right-left)/(values.length-1);
   const y=top+(bottom-top)*yOf(values[i]);
   if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.stroke();ctx.lineWidth=1;
  return {left,right,bottom};
 }

 function schedule(){if(!frame)frame=requestAnimationFrame(draw);}
 function draw(now) {
  frame=0;
  if(!details.open||body.dataset.channelSection!=='eq'||!body.getClientRects().length)return;
  schedule();
  if(now-last<34)return;
  last=now;
  const track=trackChannelTrack();
  const context=track ? getAudioContext(false) : null;
  if(track) getArrangementChannelDestination(track,context);
  const bus=track && arrangementChannels.get(track.id);
  const fx=MeldChannelCore.normalize(track?.channelFx);
  gainDb.fill(0);signal.fill(0);
  if(bus){
   if(!fx.bypass){
    const n=bus.nodes;
    const filters=[n.hp,n.low,n.mid,n.high];
    if(fx.filterType!=='off')filters.push(n.filter);
    frequencies[frequencies.length-1]=Math.min(20000,context.sampleRate*.49);
    for(let i=0;i<frequencies.length-1;i++)frequencies[i]=20*(frequencies.at(-1)/20)**(i/(frequencies.length-1));
    for(const filter of filters){
     filter.getFrequencyResponse(frequencies,magnitude,phase);
     for(let i=0;i<gainDb.length;i++) gainDb[i]+=20*Math.log10(Math.max(.00001,magnitude[i]));
    }
   }
   bus.nodes.analyser.getFloatTimeDomainData(signal);
  }
  const theme=getComputedStyle(body);
  const line=theme.getPropertyValue('--ui-line').trim()||'#536277';
  const muted=theme.getPropertyValue('--ui-muted').trim()||'#536277';
  const accent=theme.getPropertyValue('--ui-accent').trim()||'#6650b5';
  const cyan=theme.getPropertyValue('--ui-cyan').trim()||'#087b8c';
  const plot=paint(responseContext,gainDb,db=>.5-Math.max(-24,Math.min(24,db))/48,accent,line);
  responseContext.fillStyle=muted;responseContext.font='11px sans-serif';
  responseContext.fillText('0 dB',1,(plot.bottom+10)/2+3);
  for(const [label,hz] of [['20 Hz',20],['100 Hz',100],['1 kHz',1000],['10 kHz',10000]]){
   responseContext.fillText(label,plot.left+Math.log(hz/20)/Math.log(frequencies.at(-1)/20)*(plot.right-plot.left),plot.bottom+15);
  }
  paint(waveContext,signal,value=>.5-Math.max(-1,Math.min(1,value))*.48,cyan,line);
 }
 details.addEventListener('toggle',schedule);
 body.addEventListener('click',schedule);
 new ResizeObserver(schedule).observe(response);
}
