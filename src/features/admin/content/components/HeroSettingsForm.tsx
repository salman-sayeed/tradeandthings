import { ActionForm } from "../../components/ActionForm";
import { buttonClass, inputClass, labelClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import { HERO_INTERVAL, type NavbarText } from "../schemas";

type Props = {
  autoplay: boolean;
  intervalSeconds: number;
  navbarText: NavbarText;
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
};

/** Hero slider autoplay, seconds per slide and the navbar text colour over it (LANDING.md section 2). */
export function HeroSettingsForm({ autoplay, intervalSeconds, navbarText, action }: Props) {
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
      <label className={labelClass}>
        Navbar text over the hero
        <select name="navbarText" defaultValue={navbarText} className={inputClass}>
          <option value="dark">Dark (for light images)</option>
          <option value="light">Light (for dark images)</option>
        </select>
      </label>
      <button type="submit" className={buttonClass}>Save</button>
    </ActionForm>
  );
}
