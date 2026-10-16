import { ActionForm } from "../../components/ActionForm";
import { primaryButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";

type Props = {
  zoneName: string;
  areas: { id: number; name: string; isCity: boolean }[];
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
};

/** Tick the Dhaka thanas that count as the city (CHECKOUT.md 5): match the courier's own list. */
export function CityThanasForm({ zoneName, areas, action }: Props) {
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <fieldset className="grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        <legend className="mb-2 text-sm text-text-muted">Ticked thanas use {zoneName}.</legend>
        {areas.map((a) => (
          <label key={a.id} className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="areaIds" value={a.id} defaultChecked={a.isCity} className="size-5" />
            {a.name}
          </label>
        ))}
      </fieldset>
      <div><button type="submit" className={primaryButtonClass}>Save city thanas</button></div>
    </ActionForm>
  );
}
