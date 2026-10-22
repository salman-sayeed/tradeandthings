"use client";

import { cardClass } from "../../components/classes";
import { inputClass, labelClass } from "./classes";

type Props = {
  name: string;
  title: string;
  description: string;
  onTitle: (value: string) => void;
  onDescription: (value: string) => void;
};

const counter = (value: string, max: number) => (
  <span className={`text-xs font-normal tabular-nums ${value.length > max * 0.9 ? "text-warning" : "text-text-muted"}`}>{value.length} / {max}</span>
);

/** SEO title and description with counts and a plain-text search result preview (no request). */
export function ProductSeoFields({ name, title, description, onTitle, onDescription }: Props) {
  return (
    <>
      <div className={`${cardClass} flex flex-col gap-4 p-4 md:p-5`}>
        <p className="text-sm text-text-muted">Optional. Empty fields use the product name and the start of the description.</p>
        <label className={labelClass}>
          <span className="flex justify-between">SEO title {counter(title, 70)}</span>
          <input maxLength={70} value={title} onChange={(e) => onTitle(e.target.value)} className={inputClass} />
        </label>
        <label className={labelClass}>
          <span className="flex justify-between">SEO description {counter(description, 300)}</span>
          <textarea rows={3} maxLength={300} value={description} onChange={(e) => onDescription(e.target.value)} className={inputClass} />
        </label>
      </div>
      <div className={`${cardClass} flex flex-col gap-1 p-4 md:p-5`} aria-label="Search result preview">
        <p className="text-xs uppercase tracking-wide text-text-muted">Search result preview</p>
        <p className="truncate text-lg text-accent-text">{title || name || "Product name"}</p>
        <p className="line-clamp-2 text-sm text-text-muted">{description || "The start of the description shows here."}</p>
      </div>
    </>
  );
}
