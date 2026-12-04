import {Midi} from '@tonejs/midi';
export {scoreMetronomeClicks} from './score-metronome.js';

const pitchClasses = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
const child = (node, name) => Array.from(node?.children || []).find(item => item.localName === name);
const items = (node, name) => Array.from(node?.children || []).filter(item => item.localName === name);
const value = (node, name) => child(node, name)?.textContent?.trim();
const number = (node, name) => value(node, name) === undefined ? NaN : Number(value(node, name));

export function readScoreMidi(buffer) {
  let midi;
  try { midi = new Midi(buffer); }
  catch { throw Error('MIDI 文件已损坏或无法读取。'); }
  const tracks = midi.tracks.filter(track => track.notes.length && !track.instrument.percussion);
  if (!tracks.length) throw Error('MIDI 没有可排入有音高谱表的音符。');
  if (tracks.length > 16 || tracks.reduce((sum,track)=>sum+track.notes.length,0) > 12000) {
    throw Error('MIDI 音轨或音符过多，请先拆成较短的片段。');
  }
  const initialTempo = midi.header.tempos.find(entry=>entry.ticks===0);
  const initialMeter = midi.header.timeSignatures.find(entry=>entry.ticks===0);
  const initialKey = midi.header.keySignatures.find(entry=>entry.ticks===0);
  const warnings = [];
  if (!initialKey) warnings.push('源文件未标注起始调号，排谱暂不加升降号。');
  if (!initialMeter) warnings.push('源文件未标注起始拍号，按 4/4 排版。');
  if (midi.header.timeSignatures.some(entry=>entry.ticks>0) || midi.header.keySignatures.some(entry=>entry.ticks>0)) {
    warnings.push('中途变拍、转调标记暂未转写，音符音高仍保留。');
  }
  if (midi.tracks.some(track=>track.notes.length && track.instrument.percussion)) warnings.push('跳过了鼓组通道。');
  return {bpm:initialTempo?.bpm ?? 120,meter:initialMeter?.timeSignature ?? [4,4],key:initialKey,
    changes:midi.header.tempos.map(entry=>({beat:entry.ticks/midi.header.ppq,bpm:entry.bpm})),warnings,
    groups:tracks.map(track=>({name:track.name.trim() || track.instrument.name,program:track.instrument.number,channel:track.channel,
      notes:track.notes.map(note=>({midi:note.midi,velocity:note.velocity,startBeat:note.ticks/midi.header.ppq,
        endBeat:(note.ticks+note.durationTicks)/midi.header.ppq}))}))};
}

export function toPartwise(doc) {
  const root = doc.documentElement;
  if (root.localName === 'score-partwise') return doc;
  if (root.localName !== 'score-timewise') throw Error('无法读取这份 MusicXML 乐谱。');
  const result = doc.implementation.createDocument(root.namespaceURI, 'score-partwise');
  const output = result.documentElement;
  for (const attribute of root.attributes) output.setAttributeNS(attribute.namespaceURI, attribute.name, attribute.value);
  for (const element of root.children) {
    if (element.localName !== 'measure') output.append(result.importNode(element, true));
  }
  const byId = new Map();
  for (const definition of items(child(root, 'part-list'), 'score-part')) {
    const id = definition.getAttribute('id');
    const part = result.createElementNS(root.namespaceURI, 'part');
    part.setAttribute('id', id);
    byId.set(id, part);
    output.append(part);
  }
  for (const measure of items(root, 'measure')) {
    for (const input of items(measure, 'part')) {
      const part = byId.get(input.getAttribute('id'));
      if (!part) continue;
      const bar = result.createElementNS(root.namespaceURI, 'measure');
      for (const attribute of measure.attributes) bar.setAttributeNS(attribute.namespaceURI, attribute.name, attribute.value);
      for (const element of input.children) bar.append(result.importNode(element, true));
      part.append(bar);
    }
  }
  if (!output.querySelector('part > measure')) throw Error('这份 MusicXML 缺少可读的小节。');
  return result;
}

export function parseScore(doc, fallbackTempo) {
  const root = doc.documentElement;
  if (root.localName !== 'score-partwise') throw Error('此乐谱使用逐小节格式。请从制谱软件另存为逐声部 MusicXML。');
  const tempos = new Map();
  const signatures = new Map();
  const warnings = new Set();
  const conductorBars = [];
  const parts = items(root, 'part');
  const definitions = new Map(items(child(root, 'part-list'), 'score-part')
    .map(part => [part.getAttribute('id'), part]));
  if (root.querySelector('repeat, ending, sound[dacapo], sound[dalsegno], sound[tocoda], sound[fine]')) {
    warnings.add('反复和跳转记号保留在谱面上，播放与导出按书写顺序。');
  }
  const tracks = parts.map((part, partIndex) => {
    let position = 0;
    let divisions;
    let transposition = 0;
    const notes = [];
    const ties = new Map();
    for (const bar of items(part, 'measure')) {
      const barStart = position;
      let furthest = position;
      let chordStart = position;
      for (const element of bar.children) {
        switch (element.localName) {
          case 'attributes': {
            const statedDivisions = number(element, 'divisions');
            if (statedDivisions > 0) divisions = statedDivisions;
            const transpose = child(element, 'transpose');
            if (transpose) transposition = (number(transpose, 'chromatic') || 0) + 12 * (number(transpose, 'octave-change') || 0);
            const time = child(element, 'time');
            const beats = number(time, 'beats');
            const unit = number(time, 'beat-type');
            if (beats > 0 && unit > 0 && !signatures.has(position)) signatures.set(position, [beats, unit]);
            break;
          }
          case 'direction':
          case 'sound': {
            const sound = element.localName === 'sound' ? element : child(element, 'sound');
            const metro = child(child(element, 'direction-type'), 'metronome');
            const units = { whole:4, half:2, quarter:1, eighth:.5, '16th':.25 };
            const displayedRate = number(metro, 'per-minute') * units[value(metro, 'beat-unit')] * (child(metro, 'beat-unit-dot') ? 1.5 : 1);
            const bpm = Number(sound?.getAttribute('tempo')) || displayedRate;
            const offset = (number(element, 'offset') || 0) / (divisions || 1);
            const beat = Math.max(0, position + offset);
            if (bpm >= 10 && bpm <= 600 && !tempos.has(beat)) tempos.set(beat, bpm);
            break;
          }
          case 'backup':
          case 'forward': {
            const duration = number(element, 'duration') / divisions;
            if (Number.isFinite(duration) && duration > 0) {
              position = Math.max(barStart, position + (element.localName === 'forward' ? duration : -duration));
              furthest = Math.max(furthest, position);
            } else warnings.add('部分时值不完整，请核对原谱。');
            break;
          }
          case 'note': {
            if (child(element, 'grace')) {
              warnings.add('装饰音保留在谱面上，当前播放略过。');
              break;
            }
            const duration = number(element, 'duration') / divisions;
            if (!(duration > 0) || !Number.isFinite(duration)) {
              warnings.add('略过了时值不明确的音符。');
              break;
            }
            const chord = child(element, 'chord');
            const start = chord ? chordStart : position;
            if (!chord) {
              chordStart = start;
              position += duration;
            }
            furthest = Math.max(furthest, position, start + duration);
            if (child(element, 'rest')) break;
            const pitch = child(element, 'pitch');
            const octave = number(pitch, 'octave');
            const alter = number(pitch, 'alter') || 0;
            const midi = (octave + 1) * 12 + pitchClasses[value(pitch, 'step')] + alter + transposition;
            if (!Number.isInteger(midi) || midi < 0 || midi > 127 || Math.abs(alter) > 4 || octave < -1 || octave > 9) {
              warnings.add('略过了无法确定标准 MIDI 音高的音符。');
              break;
            }
            const tieTypes = [...items(element, 'tie'), ...items(child(element, 'notations'), 'tied')]
              .map(tie => tie.getAttribute('type'));
            const key = [value(element, 'staff'), value(element, 'voice'), midi].join(':');
            const preceding = tieTypes.includes('stop') && ties.get(key);
            const dynamics = Number(element.getAttribute('dynamics'));
            const velocity = dynamics > 0 ? Math.min(1,dynamics*.9/127) : .7;
            const note = preceding || { start, duration, midi, velocity, measure:bar.getAttribute('number') || String(Array.from(part.children).indexOf(bar) + 1), pitches:[] };
            note.pitches.push(pitch);
            if (preceding) {
              note.duration = Math.max(note.duration, start + duration - note.start);
              ties.delete(key);
            } else notes.push(note);
            if (tieTypes.includes('start')) ties.set(key, note);
            break;
          }
        }
      }
      position = furthest;
      if (partIndex === 0 && position > barStart) conductorBars.push([barStart,position]);
    }
    const definition = definitions.get(part.getAttribute('id'));
    const program = number(child(definition,'midi-instrument'),'midi-program');
    return { name:value(definition,'part-name') || '声部 ' + (partIndex + 1), notes, beats:position,
      program:Number.isInteger(program) && program >= 1 && program <= 128 ? program - 1 : null };
  });
  if (!tempos.has(0) && !fallbackTempo) return { needsTempo:true, tracks, warnings:[...warnings] };
  if (!tempos.has(0)) tempos.set(0, fallbackTempo);
  const changes = [...tempos].sort(([a], [b]) => a - b);
  let seconds = 0;
  const timeline = changes.map(([beat, bpm], index) => {
    if (index) seconds += (beat - changes[index - 1][0]) * 60 / changes[index - 1][1];
    return {beat, bpm, seconds};
  });
  function timeAt(beat) {
    const segment = timeline.findLast(change => change.beat <= beat) || timeline[0];
    return segment.seconds + (beat - segment.beat) * 60 / segment.bpm;
  }
  const events = tracks.flatMap(track => track.notes.map(note => ({
    ...note, time:timeAt(note.start), end:timeAt(note.start + note.duration),
  }))).sort((a, b) => a.time - b.time);
  return { tracks, events, duration:timeAt(Math.max(0, ...tracks.map(track => track.beats))), timeAt,
    changes, signatures:[...signatures], conductorBars, warnings:[...warnings] };
}

export function readNumberedScore(doc) {
  const root = doc.documentElement;
  const tonic = items(child(child(root,'identification'),'miscellaneous'),'miscellaneous-field')
    .find(field=>field.getAttribute('name')==='melohum-numbered-tonic')?.textContent.trim();
  if (!/^[A-G][b#]?$/.test(tonic ?? '')) return null;
  const scale = [0,2,4,5,7,9,11];
  const letters = Object.keys(pitchClasses);
  const tonicAlter = tonic.endsWith('#') ? 1 : tonic.endsWith('b') ? -1 : 0;
  const tonicIndex = letters.indexOf(tonic[0]);
  const tonicMidi = 60 + pitchClasses[tonic[0]] + tonicAlter;
  const bars = [];
  const title = value(child(root,'work'),'work-title') || value(root,'movement-title');
  const names = new Map(items(child(root,'part-list'),'score-part')
    .map(part=>[part.getAttribute('id'),value(part,'part-name')]));
  const writtenTypes = ['eighth','16th','32nd','64th'];
  for (const [partIndex,part] of items(root,'part').entries()) {
    let position = 0;
    let divisions = 1;
    for (const [index,bar] of items(part,'measure').entries()) {
      const start = position;
      let furthest = start;
      let currentNote;
      const measure = bars[index] ||= {number:bar.getAttribute('number') || String(index+1),start,voices:[]};
      measure.start = Math.min(measure.start,start);
      const voices = new Map();
      for (const element of bar.children) {
        if (element.localName === 'attributes') {
          divisions = number(element,'divisions') || divisions;
          const time = child(element,'time');
          if (time && !measure.meter) measure.meter = value(time,'beats') + '/' + value(time,'beat-type');
          continue;
        }
        const duration = number(element,'duration') / divisions;
        if (!(duration > 0)) continue;
        if (element.localName === 'backup' || element.localName === 'forward') {
          position = Math.max(start,position + duration * (element.localName === 'backup' ? -1 : 1));
          furthest = Math.max(furthest,position);
          continue;
        }
        if (element.localName !== 'note') continue;
        if (!child(element,'chord') || !currentNote) {
          const voice = value(element,'voice') || '1';
          if (!voices.has(voice)) voices.set(voice,[]);
          const dots = items(element,'dot').length;
          const tuplet = number(child(element,'time-modification'),'actual-notes') || 0;
          const lines = writtenTypes.indexOf(value(element,'type')) + 1;
          const fraction = duration % 1;
          const shownDots = duration >= 2 ? (fraction === .5 ? 1 : fraction === .75 ? 2 : 0) : dots;
          const detail = duration > 1 && fraction > 0 && !shownDots ||
            duration < 1 && !lines && !shownDots && !tuplet;
          currentNote = {start:position,length:duration,labels:[],lines,dots:shownDots,tuplet,detail,
            extension:Math.max(0,Math.floor(duration) - 1),
            to:items(element,'tie').some(tie=>tie.getAttribute('type')==='start')};
          voices.get(voice).push(currentNote);
          position += duration;
          furthest = Math.max(furthest,position);
        }
        if (child(element,'rest')) {
          currentNote.labels.push({text:'0',octave:0});
          continue;
        }
        const pitch = child(element,'pitch');
        if (!pitch) continue;
        const step = value(pitch,'step');
        const degree = (letters.indexOf(step)-tonicIndex+7)%7;
        const octave = number(pitch,'octave') - 4 - Math.floor((tonicIndex+degree)/7);
        const midi = 12 * (number(pitch,'octave')+1) + pitchClasses[step] + (number(pitch,'alter') || 0);
        const alter = midi-tonicMidi-12*octave-scale[degree];
        if (!Number.isInteger(alter) || Math.abs(alter)>4 || !Number.isInteger(octave) || Math.abs(octave)>9) continue;
        currentNote.labels.push({text:(alter<0?'♭'.repeat(-alter):'♯'.repeat(alter))+(degree+1),octave});
      }
      measure.voices.push({name:names.get(part.getAttribute('id')) || '声部 '+(partIndex+1),
        voices:[...voices.values()].map(notes=>notes.filter(note=>note.labels.length))});
      position = furthest;
      measure.end = Math.max(measure.end ?? 0,furthest);
    }
  }
  return {tonic,title,meter:bars[0]?.meter || '',recognized:true,bars};
}

export function scoreMidi(score, rate, transpose) {
  const midi = new Midi();
  const ppq = midi.header.ppq;
  midi.header.tempos = score.changes.map(([beat, bpm]) => ({ticks:Math.round(beat * ppq), bpm:bpm * rate}));
  midi.header.timeSignatures = score.signatures.map(([beat, timeSignature]) => ({
    ticks:Math.round(beat * ppq), timeSignature,
  }));
  midi.header.update();
  for (const part of score.tracks) {
    const track = midi.addTrack();
    track.name = part.name;
    if (part.program !== null) track.instrument.number = part.program;
    for (const note of part.notes) {
      const pitch = note.midi + transpose;
      if (pitch < 0 || pitch > 127) continue;
      track.addNote({midi:pitch, ticks:Math.round(note.start * ppq),
        durationTicks:Math.max(1, Math.round(note.duration * ppq)), velocity:note.velocity});
    }
  }
  return midi.toArray();
}

