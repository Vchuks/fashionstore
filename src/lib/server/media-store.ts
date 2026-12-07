// Saves uploaded product photos and reads them back for /media/<file>.
// DEMO STORAGE: files go in .data/uploads/ (memory on read-only hosts such as Vercel).
// For a real client, upload to Cloudinary or Supabase Storage instead.

import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const DIR = path.join(process.cwd(), ".data", "uploads");
const memory = new Map<string, Buffer>();
let useMemoryOnly = false;

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MEDIA_TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
export const SAFE_NAME = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;

// Returns the public URL (/media/<file>), or an error message for the form.
export async function savePhoto(file: File): Promise<{ url: string } | { error: string }> {
  const ext = TYPES[file.type];
  if (!ext) return { error: `"${file.name}" isn't a JPG, PNG or WebP photo.` };
  if (file.size > MAX_PHOTO_BYTES) return { error: `"${file.name}" is bigger than 4 MB. Please use a smaller photo.` };

  const name = `${randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!useMemoryOnly) {
    try {
      await fs.mkdir(DIR, { recursive: true });
      await fs.writeFile(path.join(DIR, name), bytes);
      return { url: `/media/${name}` };
    } catch {
      useMemoryOnly = true;
    }
  }
  memory.set(name, bytes);
  return { url: `/media/${name}` };
}

export async function readPhoto(name: string): Promise<Buffer | null> {
  if (!SAFE_NAME.test(name)) return null;
  if (memory.has(name)) return memory.get(name)!;
  try {
    return await fs.readFile(path.join(DIR, name));
  } catch {
    return null;
  }
}
