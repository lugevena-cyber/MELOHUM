import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import {transform} from 'esbuild';

const templates=await readFile(new URL('../public/templates.js',import.meta.url),'utf8');
const runtime=await transform(await readFile(new URL('../client/arrangement-audio.ts',import.meta.url),'utf8'),
  {loader:'ts',format:'iife',globalName:'MeldArrangementAudio'});

test('the next loop is scheduled on the same audio clock before reaching the boundary', () => {
  const audioClock={currentTime:10};
  const scheduled=[];
  let tick;
  const tracks=[{notes:[{midi:60,start:1,duration:.3},{midi:64,start:2.75,duration:.25}]}];
  const context=vm.createContext({
    tracks, arrangement:{nodes:[]}, state:{playNodes:[]}, getAudioContext:()=>audioClock,
    window:{clearInterval(){},setInterval:callback=>{tick=callback;}},
    scheduleArrangementTrackNote:(_,note,when)=>scheduled.push([note.midi,when]),
    scheduleMaterialAudio(){},
  });
  vm.runInContext(runtime.code+'\n'+templates.slice(templates.indexOf('function startArrangementScheduler'))+
    '\nstartArrangementScheduler(tracks,10.08,1,2.5,3,1);',context);
  assert.deepEqual(scheduled,[[64,10.33]]);
  audioClock.currentTime=10.3;
  tick();
  assert.deepEqual(scheduled,[[64,10.33],[60,10.58]]);
  audioClock.currentTime=12.3;
  tick();
  assert.equal(scheduled.at(-1)[0],60);
  assert.ok(Math.abs(scheduled.at(-1)[1]-12.58)<1e-9);
});
