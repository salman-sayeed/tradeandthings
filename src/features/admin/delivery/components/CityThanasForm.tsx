import { ActionForm } from "../../components/ActionForm";
import { CheckboxFilter } from "../../components/CheckboxFilter";
import type { FormResult } from "../../components/useActionForm";

type Props = {
  zoneName: string;
  areas: { id: number; name: string; isCity: boolean }[];
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
};

/** Tick the Dhaka thanas that count as the city (CHECKOUT.md 5): match the courier's own list. */
export function CityThanasForm({ zoneName, areas, action }: Props) {
  return (
    <ActionForm action={action} saveBar={{ label: "Save city thanas" }} className="flex flex-col gap-3">
      <CheckboxFilter name="areaIds" placeholder="Find a thana" noun="thanas" />
      <fieldset className="grid grid-cols-1 gap-x-4 md:grid-cols-2 lg:grid-cols-3">
        <legend className="mb-2 text-sm text-text-muted">Ticked thanas use {zoneName}.</legend>
        {areas.map((a) => (
          <label key={a.id} data-filter-text={a.name.toLowerCase()} className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="areaIds" value={a.id} defaultChecked={a.isCity} className="size-5 accent-[var(--color-accent-text)]" />
            {a.name}
          </label>
        ))}
      </fieldset>
    </ActionForm>
  );
}
