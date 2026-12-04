import assert from 'node:assert/strict';
import test from 'node:test';
import { transform } from 'esbuild';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../client/timeline-regions.ts', import.meta.url), 'utf8');
const { code } = await transform(source, { loader: 'ts', format: 'esm' });
const { regions, move, split, repeat } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

test('MIDI regions end at their last note and can still be split and moved', () => {
  const notes = [.25, .75, 5.25, 5.75].map(start => ({ midi: 60, start, duration: .125 }));
  const content = { notes, audioClips: [] };
  const [first, second] = regions(notes, [], 2, 1);
  assert.deepEqual([first.indices, second.indices], [[0, 1], [2, 3]]);
  notes[0].timelineTail=3;
  assert.equal(regions(notes, [], 2, 1)[0].end, .875);
  const divided = split(content, first, .5, 1, 'left', 'right');
  const [left] = regions(divided.notes, [], 2, 1);
  const moved = move(divided, left, 2, 'unused');
  assert.deepEqual(moved.notes.map(note => note.start), [2.25, .75, 5.25, 5.75]);
  assert.deepEqual(moved.notes.map(note => note.duration), notes.map(note => note.duration));
  assert.equal(regions(moved.notes, [], 2, 1).length, 3);
});

test('an appended blank region becomes a cropped MIDI region when filled', () => {
  const midiDrafts=[{id:'draft',start:4,duration:2}];
  assert.deepEqual(regions([],[],2,1,midiDrafts),[{kind:'empty',id:'draft',start:4,end:6}]);
  const notes=[{midi:60,start:4.25,duration:.5}];
  const [filled]=regions(notes,[],2,1,midiDrafts);
  assert.equal(filled.end,4.75);
  const moved=move({notes,audioClips:[],midiDrafts},filled,2,'unused');
  assert.equal(moved.notes[0].timelineRegion,'draft');
  assert.equal(moved.midiDrafts[0].start,6);
});

test('repeated MIDI is placed on the next bar and stops before existing content', () => {
  const notes = [.25, .75, 5.25].map(start => ({ midi: 60, start, duration: .125 }));
  const content = { notes, audioClips: [] };
  const [first, next] = regions(notes, [], 2, 1);
  let id=0;
  const repeated=repeat(content,first,4,2,1,next.start,()=>String(++id));
  assert.deepEqual(repeated.notes.map(note=>note.start),[.25,.75,5.25,2.25,2.75,4.25,4.75]);
  assert.deepEqual(repeated.notes.slice(0,3),notes);
  assert.equal(regions(repeated.notes,[],2,1).length,4);
  assert.equal(regions([{midi:60,start:0,duration:.2},{midi:60,start:3.4,duration:.2}],[],2,1).length,1);
});

test('repeated audio keeps the original asset and stops at the next region', () => {
  const clip={id:'one',assetId:'source',start:1,offset:.5,duration:2};
  const content={notes:[],audioClips:[clip]};
  const [first]=regions([],[clip],2,2);
  let id=0;
  const repeated=repeat(content,first,2,2,2,2.5,()=>String(++id));
  assert.deepEqual(repeated.audioClips.map(({id,start,offset,duration,assetId})=>[id,start,offset,duration,assetId]),[
    ['one',1,.5,2,'source'],['1',2,.5,1,'source']
  ]);
});

test('splitting audio uses source offsets at a different tempo', () => {
  const clip = { id: 'original', assetId: 'source', start: 2, offset: 1, duration: 4 };
  const content = { notes: [], audioClips: [clip] };
  const [region] = regions([], [clip], 2, 2);
  const divided = split(content, region, 3, 2, 'left', 'right');
  assert.deepEqual(divided.audioClips.map(({ start, offset, duration, assetId }) => [start, offset, duration, assetId]), [
    [2, 1, 2, 'source'], [3, 3, 2, 'source']
  ]);
});
