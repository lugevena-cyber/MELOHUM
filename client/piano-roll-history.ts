import type { PianoRollNote } from './piano-roll-core';

export function copyRollNotes(notes: readonly PianoRollNote[]) {
  return notes.map(note => ({ ...note }));
}

export function replaceRollNotes(target: PianoRollNote[], notes: readonly PianoRollNote[]) {
  target.splice(0, target.length, ...copyRollNotes(notes));
}

export function createPianoRollHistory() {
  const undo: PianoRollNote[][] = [];
  const redo: PianoRollNote[][] = [];

  return {
    get canUndo() { return undo.length > 0; },
    get canRedo() { return redo.length > 0; },
    clear() {
      undo.length = redo.length = 0;
    },
    record(before: PianoRollNote[], after: readonly PianoRollNote[]) {
      if (JSON.stringify(before) === JSON.stringify(after)) return false;
      undo.push(before);
      if (undo.length > 100) undo.shift();
      redo.length = 0;
      return true;
    },
    step(forward: boolean, current: readonly PianoRollNote[]) {
      const source = forward ? redo : undo;
      const destination = forward ? undo : redo;
      const previous = source.pop();
      if (previous) destination.push(copyRollNotes(current));
      return previous;
    },
  };
}
