import { createRoot } from 'react-dom/client';

type Section = {name: string; time: string};

export function createArrangementSections(container: HTMLElement, choose: (index:number)=>void) {
  const root = createRoot(container);
  let previous = '';
  return (sections: Section[], selected: number | undefined) => {
    const signature = JSON.stringify([sections, selected]);
    if (signature === previous) return;
    previous = signature;
    root.render(sections.map(({name, time}, index) =>
      <button key={index} type="button" data-arrange-section={index} onClick={()=>choose(index)} aria-pressed={index === selected}>
        {name}<small>{time}</small>
      </button>
    ));
  };
}
