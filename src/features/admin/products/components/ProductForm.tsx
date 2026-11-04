"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { cardClass } from "../../components/classes";
import { FormMessage } from "../../components/FormMessage";
import { FormTabs } from "../../components/FormTabs";
import { SaveBar } from "../../components/SaveBar";
import { useUnsavedForm } from "../../components/UnsavedChanges";
import { productInputSchema, type ProductImage, type ProductInput, type SaveResult } from "../schemas";
import type { UploadTarget } from "../server/actions";
import type { FormOptions, ProductForEdit } from "../server/queries";
import { nextStyleNumber, variantSkus } from "../sku";
import { ConsignmentField, type ConsignmentChoice } from "./ConsignmentField";
import { IdentityFields, type Identity } from "./IdentityFields";
import { ImageField } from "./ImageField";
import { ProductDetailsFields, type Details } from "./ProductDetailsFields";
import { ProductSeoFields } from "./ProductSeoFields";
import { SizeChartField } from "./SizeChartField";
import { SizeStockField, type SizeRow } from "./SizeStockField";
import { SkuPreview } from "./SkuPreview";
import { SpecsField, type Spec } from "./SpecsField";

type Props = {
  options: FormOptions;
  product: ProductForEdit | null; // null = new product
  save: (input: ProductInput) => Promise<SaveResult>;
  createUpload: (kind: "product" | "size-chart") => Promise<UploadTarget[]>;
  initialTab?: string;
};

export const PRODUCT_TABS = ["details", "sizes", "images", "filters", "seo"] as const;
type TabKey = (typeof PRODUCT_TABS)[number];

// Which tab holds each field, so a failed check opens the right one (ADMIN-UI.md 3.2).
const TAB_OF: Partial<Record<keyof ProductInput, TabKey>> = {
  sizes: "sizes", consignmentId: "sizes", newConsignment: "sizes",
  images: "images", sizeChartUrl: "images", filterOptionIds: "filters", seoTitle: "seo", seoDescription: "seo",
};

function sizeRows(labels: string[], variants: ProductForEdit["variants"] = []): SizeRow[] {
  return labels.map((label) => {
    const v = variants.find((x) => x.label === label);
    return { label, checked: v ? v.active : false, openingStock: 0, existing: v ? { sku: v.sku, stock: v.stock } : null };
  });
}

const toInt = (v: string) => (v.trim() === "" ? null : Math.round(Number(v)));
const card = `${cardClass} flex flex-col gap-4 p-4 md:p-5`;

/** The product form (docs/ADMIN.md 4.6): one form and one save, in five tabs. Discard remounts it. */
export function ProductForm(props: Props) {
  const [generation, setGeneration] = useState(0);
  return <ProductFormBody key={generation} {...props} onDiscard={() => setGeneration((g) => g + 1)} />;
}

function ProductFormBody({ options, product, save, createUpload, initialTab, onDiscard }: Props & { onDiscard: () => void }) {
  const category = options.categories.find((c) => c.id === product?.categoryId);
  const [identity, setIdentity] = useState<Identity>({
    topId: category ? (category.parentId ?? category.id) : null,
    subId: category?.parentId ? category.id : null,
    styleNumber: product?.styleNumber ?? null,
    colourCode: product?.colourCode ?? "",
    sizeSet: product?.sizeSet ?? "",
  });
  const labelsOf = (set: string) => options.sizeSets.find((s) => s.code === set)?.labels ?? [];
  const [sizes, setSizes] = useState<SizeRow[]>(sizeRows(labelsOf(identity.sizeSet), product?.variants));
  const [details, setDetails] = useState<Details>({
    name: product?.name ?? "", price: product ? String(product.price) : "", oldPrice: product?.oldPrice ? String(product.oldPrice) : "",
    brandId: product?.brandId ? String(product.brandId) : "", description: product?.description ?? "",
    upcoming: product?.upcoming ?? false, showPrice: product?.showPrice ?? true,
  });
  const [specs, setSpecs] = useState<Spec[]>(product?.specs ?? []);
  const [filterIds, setFilterIds] = useState<number[]>(product?.filterOptionIds ?? []);
  const [images, setImages] = useState<ProductImage[]>(product?.images ?? []);
  const [sizeChartUrl, setSizeChartUrl] = useState<string | null>(product?.sizeChartUrl ?? null);
  const [seoTitle, setSeoTitle] = useState(product?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(product?.seoDescription ?? "");
  const [consignment, setConsignment] = useState<ConsignmentChoice>({ selected: "", number: "", originId: "" });
  const [error, setError] = useState<string | null>(null);
  const [errorTabs, setErrorTabs] = useState<TabKey[]>([]);
  const [tab, setTab] = useState<TabKey>((PRODUCT_TABS as readonly string[]).includes(initialTab ?? "") ? (initialTab as TabKey) : "details");
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const { dirty, markClean } = useUnsavedForm(formRef, true);

  const top = options.categories.find((c) => c.id === identity.topId);
  const hasSubs = options.categories.some((c) => c.parentId !== null && c.parentId === identity.topId);
  const leaf = options.categories.find((c) => c.id === (hasSubs ? identity.subId : identity.topId));
  const nextStyle = leaf ? nextStyleNumber(options.lastStyleNumbers[leaf.id]) : null;
  const newSizes = sizes.filter((s) => s.checked && !s.existing);
  const needsConsignment = newSizes.some((s) => s.openingStock > 0);
  const groups = options.filterGroups.filter((g) => g.categoryId === leaf?.id);

  const skus =
    product ? newSizes.map((s) => `${product.productCode}-${s.label}`)
    : top && leaf && identity.colourCode && nextStyle
      ? variantSkus({
          topCode: top.code,
          subCode: hasSubs ? leaf.code : null,
          styleNumber: identity.styleNumber ?? nextStyle,
          colourCode: identity.colourCode,
          sizes: newSizes.map((s) => s.label),
        })
      : [];
  const styleNote = !product && identity.styleNumber === null && nextStyle
    ? `Style ${nextStyle} is the next free number here. If another admin saves a new style in this subcategory first, this one gets the next number.`
    : null;

  function changeIdentity(next: Identity) {
    if (next.sizeSet !== identity.sizeSet) setSizes(sizeRows(labelsOf(next.sizeSet)));
    if (next.topId !== identity.topId || next.subId !== identity.subId) setFilterIds([]);
    setIdentity(next);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = productInputSchema.safeParse({
      id: product?.id,
      categoryId: leaf?.id ?? 0,
      colourCode: identity.colourCode,
      sizeSet: identity.sizeSet,
      styleNumber: identity.styleNumber,
      brandId: details.brandId ? Number(details.brandId) : null,
      name: details.name,
      price: toInt(details.price) ?? 0,
      oldPrice: toInt(details.oldPrice),
      upcoming: details.upcoming,
      showPrice: details.showPrice,
      description: details.description,
      specs: specs.filter((s) => s.label.trim() || s.value.trim()),
      sizeChartUrl,
      seoTitle,
      seoDescription,
      filterOptionIds: filterIds,
      images,
      sizes: sizes
        .filter((s) => s.existing || s.checked)
        .map((s) => ({ label: s.label, active: s.checked, openingStock: s.existing ? 0 : s.openingStock })),
      consignmentId: consignment.selected && consignment.selected !== "new" ? Number(consignment.selected) : null,
      newConsignment: {
        number: consignment.selected === "new" ? consignment.number : "",
        originId: consignment.originId ? Number(consignment.originId) : null,
      },
    } satisfies Record<keyof ProductInput, unknown>);
    if (!parsed.success) {
      const tabs = [...new Set(parsed.error.issues.map((i) => TAB_OF[i.path[0] as keyof ProductInput] ?? "details"))];
      setErrorTabs(tabs);
      setTab(PRODUCT_TABS.find((t) => tabs.includes(t)) ?? "details");
      setError(parsed.error.issues[0]?.message ?? "Check the fields.");
      return;
    }
    setErrorTabs([]);
    startTransition(async () => {
      markClean(); // the save redirects to the saved product
      const result = await save(parsed.data);
      if (result?.error) setError(result.error);
    });
  }

  const panels: Record<TabKey, React.ReactNode> = {
    details: (
      <>
        <div className={card}>
          {product ? (
            <p className="text-sm">
              <span className="font-semibold">{product.productCode}</span>
              <span className="text-text-muted"> · category, style, colour and size set are locked once created</span>
            </p>
          ) : (
            <IdentityFields options={options} value={identity} onChange={changeIdentity} nextStyle={nextStyle} />
          )}
        </div>
        <div className={card}><ProductDetailsFields value={details} onChange={setDetails} brands={options.brands} /></div>
        <div className={card}><SpecsField specs={specs} onChange={setSpecs} /></div>
      </>
    ),
    sizes: (
      <>
        <div className={card}>
          {identity.sizeSet ? <SizeStockField rows={sizes} onChange={setSizes} /> : <p className="text-sm text-text-muted">Choose the size set on the Details tab first.</p>}
          {product ? <p className="text-sm text-text-muted">Stock of existing sizes changes on the <Link href={`/admin/stock?q=${encodeURIComponent(product.productCode)}`} className="text-accent-text underline">Stock screen</Link>, where every change is logged.</p> : null}
        </div>
        {needsConsignment ? <div className={card}><ConsignmentField options={options} value={consignment} onChange={setConsignment} /></div> : null}
        <SkuPreview skus={skus} note={styleNote} />
      </>
    ),
    images: (
      <>
        <div className={card}><ImageField images={images} onChange={setImages} createUpload={createUpload} /></div>
        <div className={card}><SizeChartField url={sizeChartUrl} onChange={setSizeChartUrl} createUpload={createUpload} /></div>
      </>
    ),
    filters: (
      <div className={card}>
        {!leaf ? <p className="text-sm text-text-muted">Choose the category on the Details tab first.</p>
          : !groups.length ? <p className="text-sm text-text-muted">{leaf.name} has no filter groups. Add them on the category.</p>
          : groups.map((group) => (
            <fieldset key={group.id} className="flex flex-col gap-1">
              <legend className="mb-1 text-sm font-semibold">{group.name}</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-1">
                {group.options.map((o) => (
                  <label key={o.id} className="flex min-h-10 items-center gap-2 text-sm">
                    <input type="checkbox" checked={filterIds.includes(o.id)} className="size-4 accent-[var(--color-accent-text)]"
                      onChange={(e) => setFilterIds(e.target.checked ? [...filterIds, o.id] : filterIds.filter((x) => x !== o.id))} />
                    {o.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
      </div>
    ),
    seo: <ProductSeoFields name={details.name} title={seoTitle} description={seoDescription} onTitle={setSeoTitle} onDescription={setSeoDescription} />,
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex max-w-[var(--admin-form-max)] flex-col gap-5">
      <FormMessage state={{ error }} />
      <FormTabs label="Product sections" active={tab} onChange={(k) => setTab(k as TabKey)} panels={panels}
        tabs={[
          { key: "details", label: "Details", hasError: errorTabs.includes("details") },
          { key: "sizes", label: "Sizes and stock", hasError: errorTabs.includes("sizes") },
          { key: "images", label: "Images", count: images.length, hasError: errorTabs.includes("images") },
          { key: "filters", label: "Filters", count: filterIds.length || undefined, hasError: errorTabs.includes("filters") },
          { key: "seo", label: "SEO", hasError: errorTabs.includes("seo") },
        ]} />
      <SaveBar dirty={dirty} pending={pending} saveLabel={product ? "Save changes" : "Create product"} onDiscard={onDiscard}
        summary={skus.length ? `Will create ${skus.length} SKU${skus.length === 1 ? "" : "s"}` : undefined} />
    </form>
  );
}
