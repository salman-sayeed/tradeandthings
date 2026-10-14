"use client";

import { useState, useTransition } from "react";
import { productInputSchema, type ProductImage, type ProductInput, type SaveResult } from "../schemas";
import type { UploadTarget } from "../server/actions";
import type { FormOptions, ProductForEdit } from "../server/queries";
import { nextStyleNumber, variantSkus } from "../sku";
import { inputClass, labelClass } from "./classes";
import { ConsignmentField, type ConsignmentChoice } from "./ConsignmentField";
import { IdentityFields, type Identity } from "./IdentityFields";
import { ImageField } from "./ImageField";
import { SizeChartField } from "./SizeChartField";
import { SizeStockField, type SizeRow } from "./SizeStockField";
import { SkuPreview } from "./SkuPreview";
import { SpecsField, type Spec } from "./SpecsField";

type Props = {
  options: FormOptions;
  product: ProductForEdit | null; // null = new product
  save: (input: ProductInput) => Promise<SaveResult>;
  createUpload: (kind: "product" | "size-chart") => Promise<UploadTarget[]>;
};

function sizeRows(labels: string[], variants: ProductForEdit["variants"] = []): SizeRow[] {
  return labels.map((label) => {
    const v = variants.find((x) => x.label === label);
    return { label, checked: v ? v.active : false, openingStock: 0, existing: v ? { sku: v.sku, stock: v.stock } : null };
  });
}

const toInt = (v: string) => (v.trim() === "" ? null : Math.round(Number(v)));

/** The temporary product form (docs/ADMIN.md 4.2): one plain form for create and edit. */
export function ProductForm({ options, product, save, createUpload }: Props) {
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
  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [oldPrice, setOldPrice] = useState(product?.oldPrice ? String(product.oldPrice) : "");
  const [brandId, setBrandId] = useState(product?.brandId ? String(product.brandId) : "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [specs, setSpecs] = useState<Spec[]>(product?.specs ?? []);
  const [filterIds, setFilterIds] = useState<number[]>(product?.filterOptionIds ?? []);
  const [images, setImages] = useState<ProductImage[]>(product?.images ?? []);
  const [sizeChartUrl, setSizeChartUrl] = useState<string | null>(product?.sizeChartUrl ?? null);
  const [seoTitle, setSeoTitle] = useState(product?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(product?.seoDescription ?? "");
  const [consignment, setConsignment] = useState<ConsignmentChoice>({ selected: "", number: "", originId: "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const top = options.categories.find((c) => c.id === identity.topId);
  const hasSubs = options.categories.some((c) => c.parentId !== null && c.parentId === identity.topId);
  const leaf = options.categories.find((c) => c.id === (hasSubs ? identity.subId : identity.topId));
  const nextStyle = leaf ? nextStyleNumber(options.lastStyleNumbers[leaf.id]) : null;
  const newSizes = sizes.filter((s) => s.checked && !s.existing);
  const needsConsignment = newSizes.some((s) => s.openingStock > 0);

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
      brandId: brandId ? Number(brandId) : null,
      name,
      price: toInt(price) ?? 0,
      oldPrice: toInt(oldPrice),
      description,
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
      setError(parsed.error.issues[0]?.message ?? "Check the fields.");
      return;
    }
    startTransition(async () => {
      const result = await save(parsed.data); // redirects on success
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} className="flex max-w-3xl flex-col gap-6">
      {product ? (
        <p className="text-sm">
          <span className="font-semibold">{product.productCode}</span>
          <span className="text-text-muted"> · category, style, colour and size set are locked once created</span>
        </p>
      ) : (
        <IdentityFields options={options} value={identity} onChange={changeIdentity} nextStyle={nextStyle} />
      )}

      {identity.sizeSet ? <SizeStockField rows={sizes} onChange={setSizes} /> : null}

      {needsConsignment ? <ConsignmentField options={options} value={consignment} onChange={setConsignment} /> : null}

      <SkuPreview skus={skus} note={styleNote} />

      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold">Product</legend>
        <label className={`${labelClass} sm:col-span-2`}>
          Name
          <input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)}
            placeholder="Polo T-Shirt - Green" className={inputClass} />
        </label>
        <label className={labelClass}>
          Price (৳)
          <input required type="number" min={1} step={1} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} />
        </label>
        <label className={labelClass}>
          Old price (৳, optional)
          <input type="number" min={1} step={1} inputMode="numeric" value={oldPrice} onChange={(e) => setOldPrice(e.target.value)} className={inputClass} />
        </label>
        <label className={labelClass}>
          Brand
          <select value={brandId} onChange={(e) => setBrandId(e.target.value)} className={inputClass}>
            <option value="">None</option>
            {options.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Description
          <textarea rows={5} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </label>
      </fieldset>

      <SpecsField specs={specs} onChange={setSpecs} />

      {options.filterGroups.filter((g) => g.categoryId === leaf?.id).map((group) => (
        <fieldset key={group.id} className="flex flex-col gap-1">
          <legend className="text-sm font-semibold">{group.name}</legend>
          {group.options.map((o) => (
            <label key={o.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={filterIds.includes(o.id)}
                onChange={(e) => setFilterIds(e.target.checked ? [...filterIds, o.id] : filterIds.filter((x) => x !== o.id))} />
              {o.label}
            </label>
          ))}
        </fieldset>
      ))}

      <ImageField images={images} onChange={setImages} createUpload={createUpload} />
      <SizeChartField url={sizeChartUrl} onChange={setSizeChartUrl} createUpload={createUpload} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">Search engines (optional)</legend>
        <label className={labelClass}>
          SEO title
          <input maxLength={70} value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={inputClass} />
        </label>
        <label className={labelClass}>
          SEO description
          <textarea rows={2} maxLength={300} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className={inputClass} />
        </label>
      </fieldset>

      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <button type="submit" disabled={pending}
        className="self-start rounded-sm bg-accent px-4 py-2 font-semibold text-on-accent disabled:opacity-50">
        {pending ? "Saving…" : product ? "Save changes" : "Create product"}
      </button>
    </form>
  );
}
