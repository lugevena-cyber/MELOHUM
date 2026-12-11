import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const assistant=await readFile(new URL('../public/arrangement-assistant.js',import.meta.url),'utf8');
const engine=await readFile(new URL('../public/assistant-engine.js',import.meta.url),'utf8');
const selection=await readFile(new URL('../public/ai-track-selection.js',import.meta.url),'utf8');
const submit=assistant.slice(assistant.indexOf(' function submitPrompt(){'),assistant.indexOf(" function setComposeScope",assistant.indexOf(' function submitPrompt(){')));
const taskHelpers=assistant.slice(assistant.indexOf('const assistantChatOnly='),assistant.indexOf('function assistantReferenceText'));
test('compose routes only by explicit selection, never by wording or recording focus',()=>{
 const tracks=[{id:'lead',name:'主旋律',instrument:'synth',notes:[{midi:60,start:1,duration:.4}]},{id:'bass',name:'贝斯',instrument:'bass',notes:[{midi:36,start:0,duration:.4}]}];
 let selected=[],sent;
 const context=vm.createContext({prompt:{value:'A小调 106 BPM Synthwave，24小节，主旋律换成合成器，鼓贝斯和弦分轨'},assistantTask:'compose',assistantComposeScope:'song',assistantTrackTargets:null,arrangementAssistant:{connected:true,images:[]},arrangement:{tracks,baseBpm:106},state:{key:{}},aiSelectedTracks:()=>selected,assistantCatalog:()=>[{id:'synth',name:'合成器'},{id:'bass',name:'贝斯'}],drumKitFromTrack:()=>false,requestArrangementAssistance:(message,intent)=>{sent=intent;},showToast:message=>{throw Error(message);}});
 vm.runInContext(engine+'\n'+taskHelpers+'\n'+submit,context);
 vm.runInContext('assistantDrafts.compose=prompt.value; submitPrompt()',context);assert.equal(sent,'song');
 selected=tracks;context.prompt.value='重写选中轨道的旋律，音色不变';vm.runInContext('assistantDrafts.compose=prompt.value; submitPrompt()',context);
 assert.equal(sent,'song');
 context.assistantComposeScope='track';vm.runInContext('submitPrompt()',context);
 assert.deepEqual(Array.from(sent.trackEdits,edit=>edit.targetId),['lead','bass']);
 assert.ok(sent.trackEdits.every(edit=>edit.details.changeNotes&&!edit.details.changeTone));
 selected=[];assert.throws(()=>vm.runInContext('submitPrompt()',context),/选择要调整的轨道/);
 context.assistantTrackTargets={ids:['bass']};
 vm.runInContext('submitPrompt()',context);
 assert.equal(sent.trackEdits[0].targetId,'bass');
 context.state.currentView='lab';
 vm.runInContext('assistantDrafts.chat=prompt.value; submitPrompt()',context);
 assert.equal(sent,'chat');
});
test('long track rewrites produce offset segments while tone-only edits skip note generation',()=>{
 const track={id:'lead',name:'主旋律',instrument:'piano',notes:[{midi:60,start:0,duration:.5},{midi:72,start:150,duration:.5}]};
 let sent;
 const context=vm.createContext({prompt:{value:'不要钢琴声 换两个不一样的音色 旋律保留'},assistantTask:'compose',assistantComposeScope:'track',
  assistantTrackTargets:null,arrangementAssistant:{connected:true,images:[]},arrangement:{tracks:[track],baseBpm:120},state:{key:{}},
  aiSelectedTracks:()=>[track],assistantCatalog:()=>[{id:'piano',name:'钢琴',isDrum:false},{id:'flute',name:'长笛',isDrum:false}],
  drumKitFromTrack:()=>false,requestArrangementAssistance:(_,intent)=>{sent=intent;},showToast:message=>{throw Error(message);}});
 vm.runInContext(engine+'\n'+taskHelpers+'\n'+submit,context);
 vm.runInContext('assistantDrafts.compose=prompt.value; submitPrompt()',context);
 assert.equal(sent.trackEdits[0].details.changeNotes,false);
 assert.deepEqual(Array.from(sent.trackEdits[0].details.instruments,x=>x.id),['flute']);
 context.prompt.value='重写选中轨道的旋律，音色不变';vm.runInContext('assistantDrafts.compose=prompt.value; submitPrompt()',context);
 assert.deepEqual(Array.from(sent.trackEdits[0].segments,x=>[x.startBar,x.bars]),[[0,32],[64,12]]);
 track.notes=Array.from({length:144},(_,i)=>({midi:60,start:i*.2,duration:.1}));
 vm.runInContext('submitPrompt()',context);
 const segments=sent.trackEdits[0].segments;
 assert.ok(segments.length>1);
 assert.ok(segments.every(segment=>segment.notes.length<=128));
 assert.equal(segments.reduce((sum,segment)=>sum+segment.notes.length,0),144);
 track.notes=Array.from({length:129},()=>({midi:60,start:0,duration:.1}));
 assert.throws(()=>vm.runInContext('submitPrompt()',context),/单小节超过 128/);

});
test('AI target selection survives rendering, excludes deleted tracks, and resets on project change',()=>{
 const tracks=[{id:'a',name:'鼓'},{id:'b',name:'贝斯'}];
 let selected=[];
 const context=vm.createContext({assistantTrackTargets:null,arrangement:{tracks},state:{activeProjectId:'p1'},MeldWorkspaceUI:{trackSelection:{setSelectedTracks:options=>{selected=options;}}},renderAssistantState(){},arrangementAssistant:{busy:false,pending:{}}});
 vm.runInContext(selection,context);vm.runInContext("setAiTrackSelection(['a','b'])",context);
 assert.equal(vm.runInContext('aiSelectedTracks().length',context),2);
 assert.deepEqual(Array.from(selected,track=>track.id),['a','b']);
 assert.equal(context.arrangementAssistant.pending,null);
 context.arrangement.tracks=[tracks[1]];assert.equal(vm.runInContext('aiSelectedTracks().length',context),1);
 context.state.activeProjectId='p2';assert.equal(vm.runInContext('aiSelectedTracks().length',context),0);
});
test('multi-track drafts apply atomically and retain untouched tracks and rests',async()=>{
 const tracks=['a','b','c'].map((id,i)=>({id,name:id,instrument:'synth',notes:[{midi:60+i,start:2,duration:.5}]}));
 const original={tracks,bpm:120,baseBpm:120,sections:[]},nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',replaceChildren(){}});return nodes.get(id);};
 let calls=0,fail=false;
 const context=vm.createContext({AbortSignal,structuredClone,document:{getElementById:node,createElement:()=>({})},assistantChatStorageKey:()=>'u',fetch:async()=>{calls++;return fail&&calls===2?Response.json({error:'failed'},{status:500}):Response.json({song:{tracks:[{instrument:'synth',clips:[{startBar:0,bars:4,repeat:1,notes:[{midi:72,beat:4,duration:1,velocity:.8}]}]}]}});},performanceInput:{}});
 vm.runInContext(engine+'\n'+assistant,context);
 context.readSnapshot=()=>structuredClone(original);context.catalog=[{id:'synth',name:'合成器'}];
 vm.runInContext("assistantSnapshot=readSnapshot;assistantCatalog=()=>catalog;assistantContext=()=>({bpm:120,catalog});appendAssistantMessage=renderAssistantState=renderAssistantImages=()=>{};arrangementAssistant.connected=true;",context);
 context.intent={trackEdits:['a','b'].map(targetId=>({targetId,instrument:{id:'synth'},details:{bars:4,changeNotes:true,changeTone:false}}))};
 await vm.runInContext("requestArrangementAssistance('修改选轨',intent)",context);
 const pending=vm.runInContext('arrangementAssistant.pending',context);assert.equal(pending.prepared.session.tracks[2].notes[0].midi,62);assert.equal(pending.prepared.session.tracks[0].notes[0].start,2);assert.equal(pending.prepared.affected.length,2);assert.equal(original.tracks[0].notes[0].midi,60);
 fail=true;calls=0;await vm.runInContext("requestArrangementAssistance('修改选轨',intent)",context);assert.equal(vm.runInContext('arrangementAssistant.pending',context),null);assert.equal(original.tracks[0].notes[0].midi,60);
});
