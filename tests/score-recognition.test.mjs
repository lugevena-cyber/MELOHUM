import test from 'node:test';
import assert from 'node:assert/strict';
import {recognizeScore, validateScoreRecognition} from '../worker/score-recognition.js';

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

