"use client";

import { useState } from "react";

/** Server limit per photo (keep in sync with MAX_PHOTO_BYTES in lib/photo.ts). */
const MAX_BYTES = 2_000_000;
/** Longest side after shrinking — plenty for any place a photo is shown. */
const MAX_SIDE = 1600;

/**
 * Photo picker that shrinks the chosen image in the browser before upload.
 *
 * Phone cameras save 3–6 MB photos, over the 2 MB limit, and a rejected photo
 * used to bounce the whole form back with every other edit lost. Here the image
 * is redrawn at most 1600 px on its longest side as a JPEG (typically 200–500
 * KB) and swapped into the input. If it still can't get under the limit, the
 * input is marked invalid so the browser blocks the submit with a message —
 * nothing the owner typed elsewhere is lost.
 */
export function ImageInput({ name, className }: { name: string; className?: string }) {
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    input.setCustomValidity("");
    setNote(null);
    const file = input.files?.[0];
    if (!file) return;

    let out: File = file;
    // GIFs may be animated; redrawing would keep only the first frame.
    if (file.type !== "image/gif") {
      try {
        const shrunk = await shrink(file);
        if (shrunk && shrunk.size < file.size) out = shrunk;
      } catch {
        /* unreadable here (e.g. HEIC on some browsers) — fall back to the original */
      }
    }

    if (out !== file) {
      const dt = new DataTransfer();
      dt.items.add(out);
      input.files = dt.files;
    }

    if (out.size > MAX_BYTES) {
      const msg = `This photo is ${(out.size / 1e6).toFixed(1)} MB — please choose one under 2 MB.`;
      input.setCustomValidity(msg);
      setNote({ text: msg, bad: true });
      input.reportValidity();
    } else if (out !== file) {
      setNote({ text: `Resized for the web: ${(file.size / 1e6).toFixed(1)} MB → ${Math.round(out.size / 1000)} KB` });
    }
  }

  return (
    <div>
      <input type="file" name={name} accept="image/*" onChange={onChange} className={className} />
      {note && (
        <p className={`mt-1 text-xs ${note.bad ? "text-red-600" : "text-emerald-700"}`}>{note.text}</p>
      )}
    </div>
  );
}

async function shrink(file: File): Promise<File | null> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  // White under transparent PNGs, since JPEG has no transparency.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.85));
  if (!blob) return null;
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
}
