import { ActionForm } from "../../components/ActionForm";
import { buttonClass, inputClass, labelClass, smallButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import type { CategoryDetail } from "../server/queries";

type Action = (prev: FormResult, formData: FormData) => Promise<FormResult>;
type Props = {
  category: CategoryDetail;
  saveGroup: Action;
  deleteGroup: Action;
  saveOption: Action;
  deleteOption: Action;
};

const small = `${inputClass} w-full min-w-0 sm:w-auto`;

/**
 * Filter groups of a category and their options (CATEGORY-LISTING.md 11): the listing page's
 * filters and the choices on the product form. Deleting removes them from every product too.
 */
export function FilterGroupsEditor({ category, saveGroup, deleteGroup, saveOption, deleteOption }: Props) {
  return (
    <div className="flex flex-col gap-4">
      {category.filterGroups.length === 0 ? <p className="text-sm text-text-muted">No filter groups yet.</p> : null}
      {category.filterGroups.map((g) => (
        <section key={g.id} className="flex flex-col gap-3 rounded-sm border border-border p-3">
          <div className="flex flex-wrap items-end gap-3">
            <ActionForm action={saveGroup} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={g.id} />
              <input type="hidden" name="categoryId" value={category.id} />
              <label className={labelClass}>
                Group
                <input name="name" required minLength={2} maxLength={40} defaultValue={g.name} className={small} />
              </label>
              <label className={labelClass}>
                Slug
                <input name="slug" required maxLength={40} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={g.slug} className={small} />
              </label>
              <label className={labelClass}>
                Order
                <input name="sortOrder" type="number" min={0} max={9999} required defaultValue={g.sortOrder} className={`${inputClass} w-20`} />
              </label>
              <button type="submit" className={smallButtonClass}>Save</button>
            </ActionForm>
            <ActionForm action={deleteGroup} confirm={{ title: `Delete ${g.name}?`, body: "Its options are deleted too, and every product loses these choices.", confirmLabel: "Delete group", tone: "danger", typeToConfirm: "DELETE" }} className="flex items-end">
              <input type="hidden" name="id" value={g.id} />
              <button type="submit" className={`${smallButtonClass} text-danger`}>Delete group</button>
            </ActionForm>
          </div>
          <ul className="flex flex-col gap-2 pl-3">
            {g.options.map((o) => (
              <li key={o.id} className="flex flex-wrap items-end gap-2">
                <ActionForm action={saveOption} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="groupId" value={g.id} />
                  <input name="label" required maxLength={40} defaultValue={o.label} aria-label="Option label" className={small} />
                  <input name="slug" required maxLength={40} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={o.slug} aria-label="Option slug" className={small} />
                  <input name="sortOrder" type="number" min={0} max={9999} required defaultValue={o.sortOrder} aria-label="Option order" className={`${inputClass} w-20`} />
                  <button type="submit" className={smallButtonClass}>Save</button>
                </ActionForm>
                <ActionForm action={deleteOption} confirm={`Delete ${o.label}?`} className="flex items-end">
                  <input type="hidden" name="id" value={o.id} />
                  <button type="submit" className={`${smallButtonClass} text-danger`}>Delete</button>
                </ActionForm>
              </li>
            ))}
          </ul>
          <ActionForm action={saveOption} resetOnSave className="flex flex-wrap items-end gap-2 pl-3">
            <input type="hidden" name="groupId" value={g.id} />
            <label className={labelClass}>
              New option
              <input name="label" required maxLength={40} placeholder="Cotton" className={small} />
            </label>
            <label className={labelClass}>
              Slug
              <input name="slug" required maxLength={40} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="cotton" className={small} />
            </label>
            <label className={labelClass}>
              Order
              <input name="sortOrder" type="number" min={0} max={9999} required defaultValue={(g.options.at(-1)?.sortOrder ?? 0) + 10} className={`${inputClass} w-20`} />
            </label>
            <button type="submit" className={smallButtonClass}>Add option</button>
          </ActionForm>
        </section>
      ))}
      <ActionForm action={saveGroup} resetOnSave className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="categoryId" value={category.id} />
        <label className={labelClass}>
          New filter group
          <input name="name" required minLength={2} maxLength={40} placeholder="Fabric" className={small} />
        </label>
        <label className={labelClass}>
          Slug
          <input name="slug" required maxLength={40} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="fabric" className={small} />
        </label>
        <label className={labelClass}>
          Order
          <input name="sortOrder" type="number" min={0} max={9999} required defaultValue={(category.filterGroups.at(-1)?.sortOrder ?? 0) + 10} className={`${inputClass} w-20`} />
        </label>
        <button type="submit" className={buttonClass}>Add group</button>
      </ActionForm>
    </div>
  );
}
