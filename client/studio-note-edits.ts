import { clamp } from './piano-roll-core';
import type { KeyInput,PianoRollNote } from './piano-roll-core';
import { createEditHistory } from './edit-history';

type StudioKey=KeyInput&{confidence?:number;score?:number;related?:KeyInput};
type RhythmHit={start:number;duration?:number};
type Studio={notes:PianoRollNote[];key:StudioKey|null;duration:number;notesEdited:boolean;rhythmHits:RhythmHit[]};
type NoteDrag={
  note:PianoRollNote; original:PianoRollNote; startX:number; startY:number;
  geometry:{visibleDuration:number;plotWidth:number;lowMidi:number;highMidi:number;plotHeight:number};
  action:'move'|'resize'|'pitch';visualMidi:number;pitchMoved:boolean;
};
type Snapshot={key:StudioKey|null;notes:PianoRollNote[];duration:number;selected:number;edited:boolean;rhythmHits:RhythmHit[]};

export function createStudioNoteEdits(studio:Studio) {
  const history=createEditHistory<Snapshot>();
  return {
    history,
    moveDrag(drag:NoteDrag,x:number,y:number,snapTime:(seconds:number)=>number,snapPitch:(midi:number,direction:number)=>number) {
      const {note,original,geometry:g}=drag;
      const dx=x-drag.startX,dy=drag.startY-y;
      const timeDelta=dx*g.visibleDuration/g.plotWidth;
      if(drag.action==='resize'){
        note.duration=clamp(snapTime(original.duration+timeDelta),.01,60);
      }else{
        if(drag.action==='move'&&dx!==0)note.start=snapTime(original.start+timeDelta);
        drag.pitchMoved ||= Math.abs(dy)>.01;
        drag.visualMidi=clamp(original.midi+dy*(g.highMidi-g.lowMidi)/g.plotHeight,24,96);
        if(drag.pitchMoved){
          const pitch=snapPitch(drag.visualMidi,Math.sign(dy));
          if(note.midi!==pitch){note.originalMidi??=note.midi;note.midi=pitch;}
        }
      }
      if(note.start!==original.start||note.duration!==original.duration||note.midi!==original.midi)note.manualEdited=true;
    },
    capture(selected:number):Snapshot {
      return {
        key:studio.key,notes:studio.notes.map(note=>({...note})),duration:studio.duration,selected,
        edited:studio.notesEdited,rhythmHits:studio.rhythmHits.map(hit=>({...hit})),
      };
    },
    changed(before:Snapshot) {
      return before.key!==studio.key||JSON.stringify(before.notes)!==JSON.stringify(studio.notes);
    },
    restore(snapshot:Snapshot) {
      // Keep the note array identity. A replacement is interpreted as a new source by the editor.
      studio.notes.splice(0,studio.notes.length,...snapshot.notes.map(note=>({...note})));
      studio.rhythmHits=snapshot.rhythmHits.map(hit=>({...hit}));
      studio.key=snapshot.key;
      studio.duration=snapshot.duration;
      studio.notesEdited=snapshot.edited;
      return snapshot.selected;
    },
  };
}

