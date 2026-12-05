import { createEditHistory } from './edit-history';
import type { PianoRollNote } from './piano-roll-core';

export function copyRollNotes(notes: readonly PianoRollNote[]) {
  return notes.map(note => ({ ...note }));
}

export function replaceRollNotes(target: PianoRollNote[], notes: readonly PianoRollNote[]) {
  target.splice(0, target.length, ...copyRollNotes(notes));
}

export function createPianoRollHistory() {
  const history=createEditHistory<PianoRollNote[]>();
  return {
    get canUndo(){return history.canUndo;},
    get canRedo(){return history.canRedo;},
    clear:history.clear,
    record(before:PianoRollNote[],after:readonly PianoRollNote[]){
      if(JSON.stringify(before)===JSON.stringify(after))return false;
      history.record(before);
      return true;
    },
    step(forward:boolean,current:readonly PianoRollNote[]){
      return history.step(forward,()=>copyRollNotes(current));
    },
  };
}
