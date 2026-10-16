import { ActionForm } from "../../components/ActionForm";
import { buttonClass, inputClass, labelClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import type { CategoryRow } from "../server/queries";

type Props = { parents: CategoryRow[]; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Add a top-level category or a subcategory. The SKU code is fixed once products use it. */
export function NewCategoryForm({ parents, action }: Props) {
  return (
    <ActionForm action={action} className="flex flex-wrap items-end gap-3">
      <label className={labelClass}>
        Parent
        <select name="parentId" defaultValue="" className={inputClass}>
          <option value="">None (top level)</option>
          {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Name
        <input name="name" required minLength={2} maxLength={60} className={inputClass} />
      </label>
      <label className={labelClass}>
        Slug
        <input name="slug" required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="formal-shirt" className={inputClass} />
      </label>
      <label className={labelClass}>
        SKU code
        <input name="code" required minLength={2} maxLength={3} pattern="[A-Za-z]{2,3}" className={`${inputClass} w-24 uppercase`} />
      </label>
      <label className={labelClass}>
        Group label
        <input name="groupLabel" maxLength={40} placeholder="Men" className={inputClass} />
      </label>
      <label className={labelClass}>
        Sort order
        <input name="sortOrder" type="number" min={0} max={9999} defaultValue={0} className={`${inputClass} w-24`} />
      </label>
      <button type="submit" className={buttonClass}>Add category</button>
    </ActionForm>
  );
}
