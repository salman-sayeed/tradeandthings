import Link from "next/link";
import { siteConfig } from "@/config/site";
import { parseDescription } from "../../lib/parseDescription";

type ProductDetailsProps = {
  description: string | null;
  specs: { label: string; value: string }[];
};

/** Description, specifications, shipping and returns: stacked sections, not tabs (section 9) */
export function ProductDetails({ description, specs }: ProductDetailsProps) {
  const blocks = parseDescription(description);
  return (
    <section aria-labelledby="product-details" className="flex max-w-3xl flex-col gap-6">
      <h2 id="product-details" className="text-xl font-semibold md:text-2xl">Product details</h2>
      {blocks.length ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Description</h3>
          {blocks.map((block, i) =>
            block.kind === "list" ? (
              <ul key={i} className="list-disc pl-5">
                {block.items.map((item, j) => <li key={j}>{item}</li>)}
              </ul>
            ) : (
              <p key={i}>
                {block.lines.map((line, j) => (
                  <span key={j}>
                    {j > 0 ? <br /> : null}
                    {line}
                  </span>
                ))}
              </p>
            ),
          )}
        </div>
      ) : null}
      {specs.length ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Specifications</h3>
          <table className="w-full text-sm">
            <tbody>
              {specs.map((spec, i) => (
                <tr key={i} className="border-b border-border">
                  <th scope="row" className="w-1/3 py-2 pr-4 text-left font-semibold">{spec.label}</th>
                  <td className="py-2">{spec.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <h3 className="text-base font-semibold">Shipping and returns</h3>
        <p className="text-sm">{siteConfig.shippingNote}</p>
        <p className="flex gap-4 text-sm">
          <Link href="/payment-shipping" className="text-accent-text underline hover:text-primary">Payment &amp; Shipping</Link>
          <Link href="/return-refund" className="text-accent-text underline hover:text-primary">Return &amp; Refund</Link>
        </p>
      </div>
    </section>
  );
}
