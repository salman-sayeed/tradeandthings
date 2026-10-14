"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { ImageError, prepareProductImage } from "../image";
import { MAX_IMAGES, type ProductImage } from "../schemas";
import type { UploadTarget } from "../server/actions";
import { uploadToTargets } from "../upload";
import { smallButtonClass } from "./classes";

type Props = {
  images: ProductImage[];
  onChange: Dispatch<SetStateAction<ProductImage[]>>;
  createUpload: (kind: "product") => Promise<UploadTarget[]>;
};

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
};

/**
 * Gallery: 1 to 5 images, resized to WebP in the browser and uploaded straight to Storage.
 * Drag (or the arrow buttons on a phone) to reorder: image 1 is the main image, 2 the hover image.
 */
export function ImageField({ images, onChange, createUpload }: Props) {
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const picked = [...files].slice(0, MAX_IMAGES - images.length);
    if (picked.length < files.length) setError(`A product has at most ${MAX_IMAGES} images.`);
    setBusy(picked.length);
    for (const file of picked) {
      try {
        const prepared = await prepareProductImage(file);
        const targets = await createUpload("product");
        const urls = await uploadToTargets(targets, Object.fromEntries(prepared.files.map((f) => [String(f.width), f.blob])));
        const added = { url400: urls["400"]!, url800: urls["800"]!, url1200: urls["1200"]!, blurDataUrl: prepared.blurDataUrl };
        onChange((current) => [...current, added].slice(0, MAX_IMAGES));
      } catch (e) {
        setError(e instanceof ImageError || e instanceof Error ? e.message : `${file.name} could not be uploaded.`);
      }
      setBusy((n) => n - 1);
    }
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold">Images (1 to {MAX_IMAGES}, at least 1200 x 1500 px)</legend>
      <ol className="flex flex-wrap gap-3">
        {images.map((image, i) => (
          <li
            key={image.url400}
            draggable
            onDragStart={() => setDragFrom(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragFrom !== null && dragFrom !== i) onChange(move(images, dragFrom, i));
              setDragFrom(null);
            }}
            className="flex w-28 cursor-move flex-col gap-1 text-xs"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of the 400 px file */}
            <img src={image.url400} alt="" width={112} height={140} className="aspect-[4/5] w-full rounded-sm border border-border object-cover" />
            <span className="text-text-muted">{i === 0 ? "1 · Main" : i === 1 ? "2 · Hover" : i + 1}</span>
            <span className="flex gap-1">
              <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => onChange(move(images, i, i - 1))} className={smallButtonClass}>
                <ArrowLeft size={14} />
              </button>
              <button type="button" aria-label="Move right" disabled={i === images.length - 1} onClick={() => onChange(move(images, i, i + 1))} className={smallButtonClass}>
                <ArrowRight size={14} />
              </button>
              <button type="button" aria-label="Remove image" onClick={() => onChange(images.filter((_, j) => j !== i))} className={smallButtonClass}>
                <X size={14} />
              </button>
            </span>
          </li>
        ))}
      </ol>
      {images.length < MAX_IMAGES ? (
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          disabled={busy > 0}
          onChange={(e) => {
            void addFiles(e.target.files);
            e.target.value = "";
          }}
          className="text-sm"
        />
      ) : null}
      {busy > 0 ? <p className="text-sm text-text-muted">Resizing and uploading {busy} image(s)…</p> : null}
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    </fieldset>
  );
}
