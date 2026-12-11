import { Fragment } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

export type SelectOption = {value: string; label: string; disabled?: boolean};
export type OptionGroup = {label?: string; options: SelectOption[]};

export function SelectOptions({groups}: {groups: OptionGroup[]}) {
  return groups.map(({label, options}, index) => {
    const children = options.map(option => (
      <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
    ));
    return label ? <optgroup key={index} label={label}>{children}</optgroup> :
      <Fragment key={index}>{children}</Fragment>;
  });
}

const lists = new WeakMap<HTMLSelectElement, {root: ReturnType<typeof createRoot>; signature: string}>();

export function renderSelectOptions(select: HTMLSelectElement, groups: OptionGroup[], selected: string) {
  const signature = JSON.stringify(groups);
  let list = lists.get(select);
  if (!list) {
    list = {root: createRoot(select), signature: ""};
    lists.set(select, list);
  }
  if (list.signature !== signature) {
    const active = list;
    flushSync(() => active.root.render(<SelectOptions groups={groups} />));
    active.signature = signature;
  }
  if (select.value !== selected) select.value = selected;
}
