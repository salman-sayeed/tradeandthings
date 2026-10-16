import { ActionForm } from "../../components/ActionForm";
import { buttonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import type { CategoryDetail } from "../server/queries";

type Props = { category: CategoryDetail; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Size sets products in this category may use (SKU.md 5.2); the default is preselected on the product form. */
export function SizeSetsForm({ category, action }: Props) {
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <input type="hidden" name="categoryId" value={category.id} />
      <table className="w-full max-w-md text-sm">
        <thead>
          <tr className="text-left text-text-muted">
            <th className="py-1 font-normal">Size set</th>
            <th className="py-1 font-normal">Allowed</th>
            <th className="py-1 font-normal">Default</th>
          </tr>
        </thead>
        <tbody>
          {category.sizeSets.map((s) => (
            <tr key={s.code} className="border-t border-border">
              <td className="py-2">{s.name} <span className="font-mono text-text-muted">{s.code}</span></td>
              <td className="py-2">
                <input type="checkbox" name="sizeSets" value={s.code} defaultChecked={s.allowed} aria-label={`Allow ${s.name}`} className="size-5" />
              </td>
              <td className="py-2">
                <input type="radio" name="defaultSet" value={s.code} defaultChecked={s.isDefault} aria-label={`${s.name} is the default`} className="size-5" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div><button type="submit" className={buttonClass}>Save size sets</button></div>
    </ActionForm>
  );
}
