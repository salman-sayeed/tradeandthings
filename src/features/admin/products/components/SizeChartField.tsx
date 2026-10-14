"use client";

import { useState } from "react";
import { prepareSizeChart } from "../image";
import type { UploadTarget } from "../server/actions";
import { uploadToTargets } from "../upload";
import { smallButtonClass } from "./classes";

type Props = {
  url: string | null;
  onChange: (url: string | null) => void;
  createUpload: (kind: "size-chart") => Promise<UploadTarget[]>;
};

/** Optional size chart for this product only; empty means the subcategory's chart is used. */
export function SizeChartField({ url, onChange, createUpload }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const blob = await prepareSizeChart(file);
      const urls = await uploadToTargets(await createUpload("size-chart"), { full: blob });
      onChange(urls.full!);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The size chart could not be uploaded.");
    }
    setBusy(false);
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold">Size chart override (optional)</legend>
      {url ? (
        <span className="flex items-center gap-2 text-sm">
          <a href={url} target="_blank" rel="noreferrer" className="text-accent-text underline">View size chart</a>
          <button type="button" onClick={() => onChange(null)} className={smallButtonClass}>Remove</button>
        </span>
      ) : (
        <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy}
          onChange={(e) => void upload(e.target.files?.[0])} className="text-sm" />
      )}
      {busy ? <p className="text-sm text-text-muted">Uploading…</p> : null}
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    </fieldset>
  );
}
