"use client";

import type { OptionGroup } from "../../../types";
import { Checkbox } from "./Checkbox";
import { FilterGroup } from "./FilterGroup";

type OptionFilterProps = {
  group: OptionGroup;
  values: string[];
  onChange: (values: string[]) => void;
};

/** The one checkbox list for Categories, a category's own groups and Size. OR within the group. */
export function OptionFilter({ group, values, onChange }: OptionFilterProps) {
  const toggle = (value: string, checked: boolean) =>
    onChange(checked ? [...values, value] : values.filter((v) => v !== value));
  const isSize = group.param === "size";
  return (
    <FilterGroup title={group.title} active={values.length > 0} onClear={() => onChange([])}>
      {group.sections.map((section, i) => (
        <div key={section.heading ?? i} className="pt-1">
          {section.heading ? <p className="pt-2 text-xs font-semibold uppercase text-text-muted">{section.heading}</p> : null}
          <div className={isSize ? "grid grid-cols-3 gap-x-2" : undefined}>
            {section.options.map((o) => (
              <Checkbox key={o.value} label={o.label} checked={values.includes(o.value)} onChange={(c) => toggle(o.value, c)} />
            ))}
          </div>
        </div>
      ))}
    </FilterGroup>
  );
}
