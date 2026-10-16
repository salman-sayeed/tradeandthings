import { ActionForm } from "../../components/ActionForm";
import { buttonClass, inputClass, labelClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import { HERO_INTERVAL } from "../schemas";

type Props = { autoplay: boolean; intervalSeconds: number; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Hero slider autoplay and seconds per slide (LANDING.md section 2). */
export function HeroSettingsForm({ autoplay, intervalSeconds, action }: Props) {
  return (
    <ActionForm action={action} className="flex flex-wrap items-end gap-4">
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="autoplay" defaultChecked={autoplay} className="size-5" />
        Slides advance by themselves
      </label>
      <label className={labelClass}>
        Seconds per slide
        <input name="intervalSeconds" type="number" min={HERO_INTERVAL.min} max={HERO_INTERVAL.max} required
          defaultValue={intervalSeconds} className={`${inputClass} w-24`} />
      </label>
      <button type="submit" className={buttonClass}>Save</button>
    </ActionForm>
  );
}
