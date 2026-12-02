import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/score-writer.js';

const make = () => globalThis.MeldScoreWriter.create();
const hit = (midi,start,end,chain) => ({midi,start,end,chain});

test('clearing the full score removes both hands and undo restores the score and previous history',()=>{
  const writer = make();
  assert.equal(writer.clear(),false);
  writer.configure(3,8,110);
  writer.append('right',4,60);
  writer.append('left',8);
  writer.append('left',4,48);
  const before = writer.musicXml('Etude');
  assert.equal(writer.clear(),true);
  assert.equal(writer.hasEntries(),false);
  assert.equal(writer.position('right'),0);
  assert.equal(writer.position('left'),0);
  assert.doesNotMatch(writer.musicXml('Etude'),/<pitch>/);
  assert.equal(writer.lastActionCleared(),true);
  writer.append('right',4,65);
  assert.equal(writer.undo(),'right');
  assert.equal(writer.undo(),'score');
  assert.equal(writer.musicXml('Etude'),before);
  assert.equal(writer.undo(),'left');
  assert.equal(writer.position('left'),8);
});

test('cleared score remains recoverable if the current meter would exceed the bar limit',()=>{
  const writer = make();
  writer.append('left',264,48);
  writer.clear();
  writer.configure(1,16,100);
  assert.equal(writer.undo(),null);
  assert.equal(writer.hasEntries(),false);
  assert.equal(writer.lastActionCleared(),true);
  writer.configure(4,4,96);
  assert.equal(writer.undo(),'score');
  assert.equal(writer.position('left'),264);
});

test('3/8 bars have the correct duration and sustain notes across bars with a tie',()=>{
  const writer = make();
  assert.equal(writer.configure(3,8,120),true);
  writer.append('right',16,60);
  const xml = writer.musicXml('Etude');
  assert.match(xml,/<time><beats>3<\/beats><beat-type>8<\/beat-type><\/time>/);
  assert.equal(writer.barLength(),12);
  assert.match(xml,/<backup><duration>12<\/duration><\/backup>/);
  assert.equal((xml.match(/<measure number=/g)||[]).length,2);
  assert.match(xml,/<tie type="start"\/>/);
  assert.match(xml,/<tie type="stop"\/>/);
  assert.match(xml,/<sound tempo="120"\/>/);
});

test('recording preserves repeat strikes, leading rest and ordered sweep, and undoes in one action',()=>{
  const writer = make();
  writer.configure(6,8,120);
  const sweep = Symbol();
  assert.equal(writer.record('left',[hit(60,125,130),hit(60,135,140),hit(62,250,255,sweep),hit(64,250,255,sweep),hit(65,250,255,sweep)]),true);
  const xml = writer.musicXml('Take');
  assert.equal((xml.match(/<pitch>/g)||[]).length,5);
  assert.match(xml,/<voice>2<\/voice><type>16th<\/type><staff>2<\/staff><\/note><note><pitch>/);
  assert.doesNotMatch(xml,/<chord\/>/);
  assert.equal(writer.undo(),'left');
  assert.doesNotMatch(writer.musicXml('Take'),/<pitch>/);
});

test('simultaneous equal-duration hits use chord notation and different lengths retain separate voices',()=>{
  const writer = make();
  writer.configure(4,4,120);
  writer.record('right',[hit(60,0,500),hit(64,0,500),hit(67,0,250)]);
  const xml = writer.musicXml('Chord');
  assert.match(xml,/<chord\/><pitch><step>E<\/step>/);
  assert.match(xml,/<voice>3<\/voice>/);
});


test('score metadata includes composer, key, instrument and conventional flat spelling',()=>{
  const writer = make();
  const key = globalThis.MeldScoreWriter.keySignatures.find(option=>option.name==='G'&&option.mode==='minor');
  writer.append('right',8,70);
  const xml = writer.musicXml('标题',{composer:'Lin & Wu',key,instrument:'electric',instrumentName:'电吉他'});
  assert.match(xml,/<creator type="composer">Lin &amp; Wu<\/creator>/);
  assert.match(xml,/<key><fifths>-2<\/fifths><mode>minor<\/mode><\/key>/);
  assert.match(xml,/<part-name>电吉他<\/part-name>/);
  assert.match(xml,/<instrument-name>电吉他<\/instrument-name>/);
  assert.match(xml,/<midi-program>27<\/midi-program>/);
  assert.match(xml,/<pitch><step>B<\/step><alter>-1<\/alter><octave>4<\/octave><\/pitch>/);
  assert.equal(globalThis.MeldScoreWriter.chordsFor(key).get(7),'Gm');
});


test('numbered notation uses movable do with relative-major scale degrees and preserves rests',()=>{
  const writer = make();
  const key = globalThis.MeldScoreWriter.keySignatures.find(item=>item.name==='B'&&item.mode==='minor');
  writer.configure(3,4,100);
  writer.append('right',8,62);
  writer.append('right',4,66);
  writer.append('right',4);
  writer.append('right',8,74);
  const model = writer.numbered(key);
  assert.equal(model.tonic,'D');
  assert.equal(model.meter,'3/4');
  assert.deepEqual(model.bars[0][0].voices[0].map(({labels,length})=>[labels[0].text,labels[0].octave,length]),
    [['1',0,8],['3',0,4],['0',0,4],['1',1,8]]);
});

