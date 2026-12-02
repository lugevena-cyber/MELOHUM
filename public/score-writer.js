(() => {
  const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const flats = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
  const letterNames = 'CDEFGAB';
  const natural = [0,2,4,5,7,9,11];
  const major = ['Cb','Gb','Db','Ab','Eb','Bb','F','C','G','D','A','E','B','F#','C#'];
  const minor = ['Ab','Eb','Bb','F','C','G','D','A','E','B','F#','C#','G#','D#','A#'];
  const keySignatures = [major,minor].flatMap((list,index)=>list.map((name,j)=>({
    name,fifths:j-7,mode:index?'minor':'major',
  })));
  const instruments = {piano:1,brightpiano:2,warmpiano:1,electric:27,bass:34};
  const lengths = [[32,'whole'],[16,'half'],[8,'quarter'],[4,'eighth'],[2,'16th'],[1,'32nd']];
  const handNames = {right:'右手',left:'左手'};
  const escape = text => text.replace(/[&<>]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[char]));
  function pitch(midi) {
    return names[midi % 12] + (Math.floor(midi / 12) - 1);
  }
  function signedPitch(midi,fifths) {
    const order = fifths < 0 ? 'BEADGCF' : 'FCGDAEB';
    const marked = order.slice(0,Math.abs(fifths));
    for (let index=0; index<letterNames.length; index++) {
      const step = letterNames[index];
      const alter = marked.includes(step) ? Math.sign(fifths) : 0;
      const offset = midi - natural[index] - alter;
      if (offset%12===0) return {step,alter,octave:offset/12-1};
    }
    const name = (fifths<0 ? flats : names)[midi%12];
    return {step:name[0],alter:name.endsWith('b')?-1:name.endsWith('#')?1:0,octave:Math.floor(midi/12)-1};
  }
  const degreeOffsets = [0,2,4,5,7,9,11];
  function numberedTonic(key) {
    const name = major[key.fifths+7];
    const midi = 60 + natural[letterNames.indexOf(name[0])] + (name[1]==='#'?1:name[1]==='b'?-1:0);
    return {name,midi};
  }
  function degreeLabel(midi,key) {
    if (midi===null) return {text:'0',octave:0};
    const tone = numberedTonic(key);
    const delta = midi-tone.midi, chroma=(delta%12+12)%12;
    const octave = Math.floor(delta/12);
    const exact = degreeOffsets.indexOf(chroma);
    if (exact>=0) return {text:String(exact+1),octave};
    const lower = degreeOffsets.indexOf(chroma-1);
    return key.fifths<0 ? {text:'♭'+(lower+2),octave} : {text:'♯'+(lower+1),octave};
  }
  function chordsFor(key) {
    const root = natural[letterNames.indexOf(key.name[0])] + (key.name[1]==='#'?1:key.name[1]==='b'?-1:0);
    const intervals = key.mode==='minor' ? [0,2,3,5,7,8,10] : [0,2,4,5,7,9,11];
    const qualities = key.mode==='minor' ? ['m','dim','','m','m','',''] : ['','m','m','','','m','dim'];
    return new Map(intervals.map((interval,index)=>{
      const midi = 60+root+interval;
      const {step,alter} = signedPitch(midi,key.fifths);
      return [midi%12,step+(alter<0?'b':alter>0?'#':'')+qualities[index]];
    }));
  }
  function create() {
    let hands = {right:[],left:[]};
    const history = [];
    let beats = 4, unit = 4, tempo = 96;
    let writtenKey = keySignatures[7];
    const beatLength = () => 32 / unit;
    const barLength = () => beats * beatLength();
    const position = (hand, scoreHands = hands) => scoreHands[hand].reduce((end,event)=>Math.max(end,event.start+event.length),0);
    const hasEntries = () => Boolean(hands.right.length || hands.left.length);

    function configure(nextBeats, nextUnit, nextTempo) {
      if (!Number.isInteger(nextBeats) || nextBeats < 1 || nextBeats > 16 ||
          ![2,4,8,16].includes(nextUnit) || !Number.isInteger(nextTempo) || nextTempo < 30 || nextTempo > 300 ||
          Math.max(position('right'),position('left')) > 128 * nextBeats * 32 / nextUnit) return false;
      beats = nextBeats;
      unit = nextUnit;
      tempo = nextTempo;
      return true;
    }

    function add(hand, events) {
      if (!events.length || events.some(event=>event.start+event.length > 128*barLength())) return false;
      hands[hand].push(...events);
      history.push({hand,count:events.length});
      return true;
    }
    function append(hand, length, midi = null) {
      return add(hand,[{start:position(hand),length,midi}]);
    }
    function record(hand, performed) {
      const anchor = position(hand);
      const scale = tempo*8/60000;
      const lastByPitch = new Map();
      const lastByGesture = new Map();
      const events = [...performed].sort((a,b)=>a.start-b.start).map(hit=>{
        const predecessors = [lastByPitch.get(hit.midi),lastByGesture.get(hit.chain)].filter(Boolean);
        const start = Math.max(anchor + Math.round(hit.start*scale),...predecessors.map(note=>note.start+1));
        for (const prior of predecessors) prior.length = Math.min(prior.length,start-prior.start);
        const end = anchor + Math.round(hit.end*scale);
        const length = Math.max(1,end-start);
        const event = {start,length,midi:hit.midi,velocity:hit.velocity};
        lastByPitch.set(hit.midi,event);
        if (hit.chain) lastByGesture.set(hit.chain,event);
        return event;
      });
      return add(hand,events);
    }
    function clear() {
      if (!hasEntries()) return false;
      history.push({scoreHands:hands});
      hands = {right:[],left:[]};
      return true;
    }
    function undo() {
      const action = history.at(-1);
      if (!action) return;
      if (action.scoreHands) {
        const end = Math.max(position('right',action.scoreHands),position('left',action.scoreHands));
        if (end > 128 * barLength()) return null;
        hands = action.scoreHands;
        history.pop();
        return 'score';
      }
      history.pop();
      hands[action.hand].splice(-action.count);
      return action.hand;
    }

    function note(midi, length, staff, voice, {chord=false, from=false, to=false, velocity} = {}) {
      const written = midi === null ? null : signedPitch(midi,writtenKey.fifths);
      const tone = written ? '<pitch><step>'+written.step+'</step>'+(written.alter?'<alter>'+written.alter+'</alter>':'')+'<octave>'+written.octave+'</octave></pitch>' : '<rest/>';
      const ties = written ? [...(from ? ['stop'] : []),...(to ? ['start'] : [])] : [];
      const dynamics = Number.isFinite(velocity) ? ' dynamics="'+(velocity*127/90*100).toFixed(2)+'"' : '';
      return '<note'+dynamics+'>'+(chord?'<chord/>':'')+tone+'<duration>'+length+'</duration>'+
        ties.map(tie=>'<tie type="'+tie+'"/>').join('')+'<voice>'+voice+'</voice><type>'+
        lengths.find(([ticks])=>ticks===length)[1]+'</type><staff>'+staff+'</staff>'+
        (ties.length ? '<notations>'+ties.map(tie=>'<tied type="'+tie+'"/>').join('')+'</notations>' : '')+'</note>';
    }
    function voicesFor(hand) {
      const groups = new Map();
      for (const event of hands[hand]) {
        const key = event.start+':'+event.length;
        if (!groups.has(key)) groups.set(key,{start:event.start,end:event.start+event.length,notes:[],velocities:[]});
        groups.get(key).notes.push(event.midi);
        groups.get(key).velocities.push(event.velocity);
      }
      const voices = [[]];
      for (const group of [...groups.values()].sort((a,b)=>a.start-b.start)) {
        const voice = voices.find(lane=>!lane.length || lane.at(-1).end<=group.start);
        if (voice) voice.push(group);
        else voices.push([group]);
      }
      return voices;
    }
    function measureNotes(groups, bar, staff, voice) {
      const left = bar*barLength(), right = left+barLength();
      if (!groups.some(group=>group.start<right && group.end>left && group.notes.some(midi=>midi!==null))) {
        return '<note><rest measure="yes"/><duration>'+barLength()+'</duration><voice>'+voice+'</voice><staff>'+staff+'</staff></note>';
      }
      return measureTokens(groups,bar).map(({pitches,length,from,to,velocities})=>
        pitches.map((midi,index)=>note(midi,length,staff,voice,{chord:index>0,from,to,velocity:velocities?.[index]})).join('')).join('');
    }
    function measureTokens(groups,bar) {
      const left = bar*barLength(), right = left+barLength();
      let cursor = left;
      const result = [];
      const fill = (end, group = null) => {
        while (cursor < end) {
          const [length] = lengths.find(([ticks])=>cursor+ticks<=end && (cursor-left)%ticks===0);
          const pitches = group?.notes || [null];
          result.push({pitches,length,start:cursor,from:cursor>(group?.start ?? cursor),to:cursor+length<(group?.end ?? end),velocities:group?.velocities});
          cursor += length;
        }
      };
      for (const group of groups) {
        if (group.end <= left) continue;
        if (group.start >= right) break;
        fill(Math.max(left,group.start));
        fill(Math.min(right,group.end),group);
      }
      fill(right);
      return result;
    }
    function numbered(key) {
      const staves = Object.keys(hands).map(hand=>({name:handNames[hand],lanes:voicesFor(hand)}));
      const count = Math.max(1,Math.ceil(Math.max(position('right'),position('left'))/barLength()));
      return {tonic:numberedTonic(key).name,meter:beats+'/'+unit,beatsPerBar:barLength()/8,
        bars:Array.from({length:count},(_,bar)=>staves.map(({name,lanes})=>({name,
          voices:lanes.filter((lane,index)=>index===0||lane.some(group=>group.end>bar*barLength()&&group.start<(bar+1)*barLength()))
            .map(lane=>measureTokens(lane,bar).map(token=>({...token,labels:token.pitches.map(midi=>degreeLabel(midi,key))}))),
        })))};
    }
    function musicXml(title,{composer='',lyricist='',expression='',key=keySignatures[7],instrument='piano',instrumentName='三角钢琴',singleStaff=false} = {}) {
      writtenKey = key;
      const count = Math.max(1,Math.ceil(Math.max(position('right'),position('left'))/barLength()));
      const staves = singleStaff ? [voicesFor('right')] : [voicesFor('right'),voicesFor('left')];
      const lowClef = '<clef number="2"><sign>F</sign><line>4</line></clef>';
      const backup = '<backup><duration>'+barLength()+'</duration></backup>';
      const bars = Array.from({length:count},(_,bar) => {
        const start = bar === 0 ? '<attributes><divisions>8</divisions><key><fifths>'+key.fifths+'</fifths><mode>'+key.mode+'</mode></key><time><beats>'+beats+'</beats><beat-type>'+unit+'</beat-type></time><staves>'+staves.length+'</staves><clef number="1"><sign>G</sign><line>2</line></clef>'+(singleStaff?'':lowClef)+'</attributes><direction><sound tempo="'+tempo+'"/></direction>'+(expression?'<direction placement="above"><direction-type><words>'+escape(expression)+'</words></direction-type></direction>':'') : '';
        const voices = staves.flatMap((lanes,staff)=>lanes.flatMap((lane,index)=>
          index === 0 || lane.some(group=>group.end>bar*barLength()&&group.start<(bar+1)*barLength())
            ? [measureNotes(lane,bar,staff+1,staff+1+2*index)] : []));
        return '<measure number="'+(bar+1)+'">'+start+voices.join(backup)+'</measure>';
      });
      const credits = [[composer,'composer'],[lyricist,'lyricist']].filter(([name])=>name);
      const creator = credits.length ? '<identification>'+credits.map(([name,role])=>
        '<creator type="'+role+'">'+escape(name)+'</creator>').join('')+'</identification>' : '';
      const instrumentLabel = escape(instrumentName);
      const scorePart = '<score-part id="P1"><part-name>'+instrumentLabel+'</part-name>'+
        '<score-instrument id="P1-I1"><instrument-name>'+instrumentLabel+'</instrument-name></score-instrument>'+
        '<midi-instrument id="P1-I1"><midi-channel>1</midi-channel><midi-program>'+instruments[instrument]+'</midi-program></midi-instrument></score-part>';
      return '<?xml version="1.0"?><score-partwise version="4.0"><work><work-title>'+escape(title)+'</work-title></work>'+creator+
        '<part-list>'+scorePart+'</part-list><part id="P1">'+bars.join('')+'</part></score-partwise>';
    }
    return {append,record,clear,undo,configure,musicXml,numbered,position,beatLength,barLength,hasEntries,
      hasHistory:()=>history.length>0,lastActionCleared:()=>Boolean(history.at(-1)?.scoreHands)};
  }
  globalThis.MeldScoreWriter = {create,pitch,handNames,keySignatures,chordsFor,numberedTonic,degreeOffsets};
})();

