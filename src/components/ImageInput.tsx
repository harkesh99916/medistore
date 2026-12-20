"use client";

import { useState } from "react";

/** Server limit per photo (keep in sync with MAX_PHOTO_BYTES in lib/photo.ts). */
const MAX_BYTES = 2_000_000;
/** Server-accepted raster MIME types (keep in sync with ALLOWED_PHOTO_MIMES in lib/photo.ts). */
const SERVER_ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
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

    const mimeAllowedOnServer = SERVER_ALLOWED_MIMES.has(file.type.toLowerCase());
    let out: File = file;
    let convertedFormat = false;
    // GIFs may be animated; redrawing would keep only the first frame.
    if (file.type !== "image/gif") {
      // Block premature form submission while the browser decodes and resizes.
      input.setCustomValidity("Preparing photo, please wait a moment…");
      try {
        const shrunk = await shrink(file);
        // Keep the JPEG if it is smaller OR if the original format (e.g. AVIF /
        // HEIC / BMP) would be rejected by the server anyway.
        if (shrunk && (shrunk.size < file.size || !mimeAllowedOnServer)) {
          out = shrunk;
          convertedFormat = !mimeAllowedOnServer;
        }
      } catch {
        /* unreadable here (e.g. HEIC on some browsers) — fall back to the original */
      } finally {
        input.setCustomValidity("");
      }
    }

    if (out !== file) {
      const dt = new DataTransfer();
      dt.items.add(out);
      input.files = dt.files;
    }

    if (!SERVER_ALLOWED_MIMES.has(out.type.toLowerCase())) {
      const msg = "This image format isn't supported — please choose a JPG, PNG, WebP or GIF.";
      input.setCustomValidity(msg);
      setNote({ text: msg, bad: true });
      input.reportValidity();
    } else if (out.size > MAX_BYTES) {
      const msg = `This photo is ${(out.size / 1e6).toFixed(1)} MB — please choose one under 2 MB.`;
      input.setCustomValidity(msg);
      setNote({ text: msg, bad: true });
      input.reportValidity();
    } else if (convertedFormat) {
      setNote({ text: `Converted to JPG for the web (${Math.round(out.size / 1000)} KB)` });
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
