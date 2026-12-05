import type { KeyInput,PianoRollNote } from './piano-roll-core';
import { createEditHistory } from './edit-history';

type StudioKey=KeyInput&{confidence?:number;score?:number;related?:KeyInput};
type RhythmHit={start:number;duration?:number};
type Studio={notes:PianoRollNote[];key:StudioKey|null;duration:number;notesEdited:boolean;rhythmHits:RhythmHit[]};
type Snapshot={key:StudioKey|null;notes:PianoRollNote[];duration:number;selected:number;edited:boolean;rhythmHits:RhythmHit[]};

export function createStudioNoteEdits(studio:Studio) {
  const history=createEditHistory<Snapshot>();
  return {
    history,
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

