import { createStore } from 'zustand/vanilla';

type History<T>={undo:T[];redo:T[]};

export function createEditHistory<T>(limit=100) {
  const store=createStore<History<T>>(()=>({undo:[],redo:[]}));
  return {
    get canUndo(){return store.getState().undo.length>0;},
    get canRedo(){return store.getState().redo.length>0;},
    clear(){store.setState({undo:[],redo:[]});},
    record(before:T){store.setState(({undo})=>({undo:[...undo,before].slice(-limit),redo:[]}));},
    step(forward:boolean,capture:()=>T){
      const {undo,redo}=store.getState();
      const source=forward?redo:undo;
      if(!source.length)return;
      const previous=source[source.length-1];
      const current=capture();
      store.setState(forward?{undo:[...undo,current],redo:redo.slice(0,-1)}:{undo:undo.slice(0,-1),redo:[...redo,current]});
      return previous;
    },
  };
}

