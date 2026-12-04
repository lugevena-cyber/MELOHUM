import test from 'node:test';
import assert from 'node:assert/strict';
import {recognizeScore, validateScoreRecognition} from '../worker/score-recognition.js';
import {scoreMetronomeClicks} from '../client/score-metronome.js';

const event = (at,len,pitches,tie=null) => ({at,len,pitches,tie});
const staff = {
  kind:'staff',title:'A & B',tonic:null,meter:[4,4],tempo:null,key:0,unclear:[],
  parts:[{name:'Piano',clef:'G',measures:[{number:'1',events:[
    event(0,48,['C4','E4']),event(0,96,['G3']),event(48,48,[]),event(96,24,null),event(120,24,['F#4'])
  ]}]}],
};

test('staff recognition serializes chords, rests and independent voices without guessing unknown notes or tempo',()=>{
  const result = validateScoreRecognition(staff,'auto');
  assert.match(result.musicxml,/<work-title>A &amp; B<\/work-title>/);
  assert.doesNotMatch(result.musicxml,/melohum-numbered-tonic/);
  assert.match(result.musicxml,/<chord\/><pitch>/);
  assert.match(result.musicxml,/<backup><duration>48<\/duration><\/backup>/);
  assert.match(result.musicxml,/<voice>2<\/voice>/);
  assert.match(result.musicxml,/<rest\/>/);
  assert.match(result.musicxml,/<forward><duration>24<\/duration><\/forward>/);
  assert.doesNotMatch(result.musicxml,/<sound tempo=/);
  assert.match(result.warnings.join(' '),/未识别音高/);
});

test('numbered recognition converts scale degree, accidentals and octave dots relative to the tonic',()=>{
  const numbered = {...staff,kind:'numbered',key:null,tonic:'D',parts:[
    {name:'Melody',clef:null,measures:[{number:'1',events:[event(0,48,['1@0']),event(48,48,['b3@-1']),event(96,48,['#4@1'])]}]}
  ]};
  const result = validateScoreRecognition(numbered,'numbered');
  assert.match(result.musicxml,/<miscellaneous-field name="melohum-numbered-tonic">D<\/miscellaneous-field>/);
  assert.match(result.musicxml,/<step>D<\/step><octave>4<\/octave>/);
  assert.match(result.musicxml,/<step>F<\/step><octave>3<\/octave>/);
  assert.match(result.musicxml,/<step>G<\/step><alter>1<\/alter><octave>5<\/octave>/);
  assert.throws(()=>validateScoreRecognition({...numbered,tonic:null},'numbered'),{status:422});
  assert.throws(()=>validateScoreRecognition(staff,'numbered'),{status:502});
});

test('cloud endpoint forwards one image to the configured provider, validates the response and accounts for tokens',async t=>{
  const image = 'data:image/jpeg;base64,/9j/4AAQ';
  const env = {MUSIC_AI_URL:'https://example.test/chat',MUSIC_AI_MODEL:'vision',MUSIC_AI_KEY:'test-key',
    DB:{prepare:()=>({bind:()=>({all:async()=>({results:[{count:1}]})})})}};
  const mock = t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(url,env.MUSIC_AI_URL);
    const body = JSON.parse(options.body);
    assert.equal(body.model,'vision');
    assert.equal(body.messages[1].content[1].image_url.url,image);
    return Response.json({choices:[{message:{content:JSON.stringify(staff)}}],usage:{prompt_tokens:321,completion_tokens:123}});
  });
  let tokens;
  const response = await recognizeScore(new Request('https://example.test/api/score/recognize',{
    method:'POST',body:JSON.stringify({image,format:'staff'})
  }),env,{id:'test'},value=>{tokens=value;});
  assert.equal(response.status,200);
  assert.equal((await response.json()).kind,'staff');
  assert.equal(tokens.prompt_tokens,321);
  assert.equal(mock.mock.callCount(),1);
});


test('numbered notation can preserve a printed meter change and written tonic',()=>{
 const score={...staff,kind:'numbered',tonic:'1=D',meter:'6/8',parts:[{name:'Melody',measures:[
  {events:[event(0,24,['1@0']),event(24,120,['2@0'])]},
  {meter:[2,8],events:[event(0,48,['♯4@0'])]},
  {meter:[6,8],events:[event(0,144,['3@0'])]}
 ]}]};
 const result=validateScoreRecognition(score,'numbered');
 const meters=[...result.musicxml.matchAll(/<time><beats>(\d+)<\/beats><beat-type>(\d+)/g)].map(match=>match.slice(1));
 assert.deepEqual(meters,[['6','8'],['2','8'],['6','8']]);
 assert.match(result.musicxml,/<step>G<\/step><alter>1<\/alter>/);
});

const opening = (lengths,lines) => {
 let at = 0;
 const events = ['1@1','2@1','3@1','2@1','1@1','6@0'].map((pitch,index)=>{
  const len = lengths[index];
  const note = {...event(at,len,[pitch]),rhythm:{lines:lines[index],dots:0,dashes:0,triplet:false}};
  at += len;
  return note;
 });
 return {...staff,kind:'numbered',tonic:'D',meter:[6,8],parts:[{name:'旋律',measures:[{events}]}]};
};

test('one shared underline per group gives six eighth notes and a full 6/8 bar',()=>{
 const wrongTicks = [24,12,12,24,12,12];
 const result = validateScoreRecognition(opening(wrongTicks,Array(6).fill(1)),'numbered','strict');
 const durations = [...result.musicxml.matchAll(/<duration>(\d+)<\/duration>/g)].map(match=>Number(match[1]));
 assert.deepEqual(durations,Array(6).fill(24));
 assert.doesNotMatch(result.musicxml,/<(?:forward|backup)>/);
 assert.equal((result.musicxml.match(/<type>eighth<\/type>/g) || []).length,6);
});

test('metronome uses compound beats in 6/8 and switches to eighths in 2/8',()=>{
 const clicks = scoreMetronomeClicks({
  signatures:[[0,[6,8]],[3,[2,8]]],
  conductorBars:[[0,3],[3,4]],
  timeAt:beat=>beat*60/73
 });
 assert.deepEqual(clicks,[
  {time:0,accent:true},{time:90/73,accent:false},
  {time:180/73,accent:true},{time:210/73,accent:false},
 ]);
});

test('a shortened 6/8 bar prompts a retry and is labeled unverified if still inconsistent',async t=>{
 const image='data:image/png;base64,AA==';
 const env={MUSIC_AI_URL:'https://example.test/chat',MUSIC_AI_MODEL:'vision',MUSIC_AI_KEY:'test-key',
  DB:{prepare:()=>({bind:()=>({all:async()=>({results:[{count:1}]})})})}};
 const score=opening([24,12,12,24,12,12],[1,2,2,1,2,2]);
 const mock=t.mock.method(globalThis,'fetch',async (_,options)=>{
  const {messages}=JSON.parse(options.body);
  if (messages[1].content[0].text.includes('failed validation')) {
   assert.match(messages[1].content[0].text,/96 \/ 144/);
   assert.match(messages[1].content[0].text,/共享减时线/);
  }
  return Response.json({choices:[{message:{content:JSON.stringify(score)}}]});
 });
 const response=await recognizeScore(new Request('https://example.test/api/score/recognize',{
  method:'POST',body:JSON.stringify({image,format:'numbered'})
 }),env,{id:'test'});
 const result=await response.json();
 assert.equal(mock.mock.callCount(),2);
 assert.match(result.warnings.join(' '),/节奏待校对.*96 \/ 144/);
});

test('a rejected score gets one correction pass against the original image',async t=>{
 const image='data:image/jpeg;base64,/9j/4AAQ';
 const env={MUSIC_AI_URL:'https://example.test/chat',MUSIC_AI_MODEL:'vision',MUSIC_AI_KEY:'test-key',
  DB:{prepare:()=>({bind:()=>({all:async()=>({results:[{count:1}]})})})}};
 let attempts=0;
 t.mock.method(globalThis,'fetch',async (_,options)=>{
  const {messages}=JSON.parse(options.body);
  assert.equal(messages[1].content[1].image_url.url,image);
  attempts+=1;
  if(attempts===2)assert.match(messages[1].content[0].text,/拍号格式有误/);
  const score=attempts===1?{...staff,meter:[6,8,2,8]}:staff;
  return Response.json({choices:[{message:{content:JSON.stringify(score)}}]});
 });
 const result=await recognizeScore(new Request('https://example.test/api/score/recognize',{
   method:'POST',body:JSON.stringify({image,format:'auto'})
 }),env,{id:'test'});
 assert.equal(result.status,200);
 assert.equal(attempts,2);
});
