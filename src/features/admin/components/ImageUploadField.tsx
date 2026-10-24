"use client";

import { useState } from "react";
import { CONTENT_SPECS, prepareContentImage, prepareSizeChart } from "../products/image";
import type { UploadKind, UploadTarget } from "../products/server/actions";
import { uploadToTargets } from "../products/upload";
import { smallButtonClass } from "./classes";

type Props = {
  /** Form field that carries the uploaded URL (a hidden input). */
  name: string;
  label: string;
  /** Hero images use HeroImageField (no crop, focal point). */
  kind: keyof typeof CONTENT_SPECS | "size-chart";
  defaultUrl: string | null;
  required?: boolean;
  createUpload: (kind: UploadKind) => Promise<UploadTarget[]>;
};

/**
 * One image for a plain admin form, through the product image pipeline (SPEC section 12):
 * resized to WebP in the browser, uploaded with a signed URL, the URL kept in a hidden input.
 */
export function ImageUploadField({ name, label, kind, defaultUrl, required = false, createUpload }: Props) {
  const [url, setUrl] = useState(defaultUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const spec = kind === "size-chart" ? null : CONTENT_SPECS[kind];

  async function upload(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const blob = kind === "size-chart" ? await prepareSizeChart(file) : await prepareContentImage(file, kind);
      const size = kind === "size-chart" ? "full" : kind;
      const urls = await uploadToTargets(await createUpload(kind), { [size]: blob });
      setUrl(urls[size]!);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The image could not be uploaded.");
    }
    setBusy(false);
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="text-sm">{label}{required ? "" : " (optional)"}</legend>
      <input type="hidden" name={name} value={url ?? ""} />
      {url ? (
        <div className="flex flex-wrap items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an uploaded file */}
          <img src={url} alt="" className="h-16 max-w-40 rounded-sm border border-border bg-bg-subtle object-contain" />
          <label className={`${smallButtonClass} cursor-pointer focus-within:outline-2 focus-within:outline-primary`}>
            Replace
            <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} className="sr-only"
              onChange={(e) => void upload(e.target.files?.[0])} />
          </label>
          {required ? null : <button type="button" onClick={() => setUrl(null)} className={smallButtonClass}>Remove</button>}
        </div>
      ) : (
        <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} required={required}
          onChange={(e) => void upload(e.target.files?.[0])} className="max-w-full text-sm" />
      )}
      {spec ? (
        <p className="text-xs text-text-muted">
          {kind === "logo" ? "Transparent background, about 300 x 120 px" : `At least ${spec.width} x ${spec.height} px, cropped to fit`}
        </p>
      ) : null}
      {busy ? <p className="text-sm text-text-muted">Uploading…</p> : null}
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    </fieldset>
  );
}
