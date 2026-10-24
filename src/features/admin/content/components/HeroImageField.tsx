"use client";

import { useState } from "react";
import type { FocalPoint } from "@/lib/focal-point";
import { smallButtonClass } from "../../components/classes";
import { HERO_SPECS, type HeroKind } from "../../products/hero-rules";
import { prepareHeroImage } from "../../products/image";
import { HERO_SMALL_FILES } from "../../products/image-url";
import type { UploadKind, UploadTarget } from "../../products/server/actions";
import { uploadToTargets } from "../../products/upload";
import { FocalPointPicker } from "./FocalPointPicker";
import { HeroCropPreview } from "./HeroCropPreview";

type Props = {
  kind: HeroKind;
  label: string;
  /** Form field names: full-width URL, small-width URL, focal X and Y */
  names: { url: string; smallUrl: string; x: string; y: string };
  defaultUrl: string | null;
  /** Null on slides uploaded before Oct 24 */
  defaultSmallUrl: string | null;
  defaultFocal: FocalPoint;
  createUpload: (kind: UploadKind) => Promise<UploadTarget[]>;
};

type Size = { width: number; height: number };

/**
 * One hero image (desktop or mobile): uploaded without a crop at two widths (DESIGN-TOKENS.md
 * section 5), then a focal point and a preview of how each screen shape crops it on the live site.
 */
export function HeroImageField({ kind, label, names, defaultUrl, defaultSmallUrl, defaultFocal, createUpload }: Props) {
  const spec = HERO_SPECS[kind];
  const [url, setUrl] = useState(defaultUrl);
  const [smallUrl, setSmallUrl] = useState(defaultSmallUrl);
  const [focal, setFocal] = useState(defaultFocal);
  const [fileSize, setFileSize] = useState<Size | null>(null);
  const [source, setSource] = useState<Size | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  async function upload(file: File | undefined) {
    if (!file) return;
    setError(null);
    setWarning(null);
    setBusy(true);
    try {
      const prepared = await prepareHeroImage(file, kind);
      const urls = await uploadToTargets(await createUpload(kind), prepared.blobs);
      setUrl(urls[kind]!);
      setSmallUrl(urls[HERO_SMALL_FILES[kind]]!);
      setSource({ width: prepared.width, height: prepared.height });
      setFileSize(null); // read again from the new file
      setWarning(prepared.warning);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The image could not be uploaded.");
    }
    setBusy(false);
  }

  const fileInput = (
    <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} required={!url}
      onChange={(e) => {
        void upload(e.target.files?.[0]);
        e.target.value = ""; // the same file can be chosen again after an error
      }}
      className={url ? "sr-only" : "max-w-full text-sm"} />
  );

  return (
    <fieldset className="flex min-w-0 flex-col gap-3 border-t border-border pt-3">
      <legend className="text-sm font-medium">{label}</legend>
      <input type="hidden" name={names.url} value={url ?? ""} />
      <input type="hidden" name={names.smallUrl} value={smallUrl ?? ""} />
      {url ? (
        <label className={`${smallButtonClass} w-fit cursor-pointer focus-within:outline-2 focus-within:outline-primary`}>
          Replace image
          {fileInput}
        </label>
      ) : fileInput}
      <p className="text-xs text-text-muted">
        {spec.width} x {spec.height} px recommended ({spec.orientation}), at least {spec.minWidth} px wide. Not cropped: set the focal point to keep the subject in view.
      </p>
      {busy ? <p className="text-sm text-text-muted">Uploading…</p> : null}
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      {warning ? <p role="status" className="rounded-md bg-warning-subtle px-3 py-2 text-sm">{warning}</p> : null}

      {url ? (
        <>
          {/* Reads the stored file's size; also shown for slides saved before this field existed */}
          {/* eslint-disable-next-line @next/next/no-img-element -- hidden probe for the file's pixel size */}
          <img src={url} alt="" hidden onLoad={(e) => setFileSize({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })} />
          <FocalPointPicker src={url} focal={focal} onChange={setFocal} names={{ x: names.x, y: names.y }} size={fileSize} />
          {source && fileSize && source.width !== fileSize.width ? (
            <p className="text-xs text-text-muted">Original {source.width} x {source.height} px, saved at {fileSize.width} x {fileSize.height} px.</p>
          ) : null}
          <div className="flex flex-col gap-1">
            <p className="text-sm">How it shows on the live site</p>
            <HeroCropPreview src={url} focal={focal} device={kind === "hero-desktop" ? "desktop" : "mobile"} />
          </div>
        </>
      ) : null}
    </fieldset>
  );
}
