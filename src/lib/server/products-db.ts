// Server-only product storage, edited from /admin/products.
//
// DEMO STORAGE: like orders, products are saved in .data/products.json and uploaded photos
// in .data/uploads/. Until the owner saves for the first time, the starting catalogue in
// src/data/products.ts is used. On hosts with a read-only disk (e.g. Vercel) changes are
// kept in memory only. For a real client, use a database (Supabase/MongoDB) and an image
// host (Cloudinary, Supabase Storage); only this file and media-store.ts need to change.
//
// `npm run import:fakestore` fills .data/products.json with 10 sample products from the
// Fake Store API (restart the dev server afterwards: shop pages cache the product list,
// and only saves made through the admin refresh that cache automatically).

import { promises as fs } from "node:fs";
import path from "node:path";
import { cacheTag } from "next/cache";
import { seedProducts, withDefaultImage, type Product } from "@/data/products";

export const PRODUCTS_TAG = "products";
const FILE = path.join(process.cwd(), ".data", "products.json");

let memory: Product[] | null = null;
let useMemoryOnly = false;
let queue: Promise<unknown> = Promise.resolve();

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

async function readAll(): Promise<Product[]> {
  if (useMemoryOnly && memory) return memory;
  if (!useMemoryOnly) {
    try {
      return JSON.parse(await fs.readFile(FILE, "utf8")) as Product[];
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") useMemoryOnly = true;
    }
  }
  return memory ?? seedProducts;
}

async function writeAll(list: Product[]) {
  memory = list;
  if (useMemoryOnly) return;
  try {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(list, null, 2), "utf8");
  } catch {
    useMemoryOnly = true;
  }
}

// ── Reads for the shop (cached; refreshed the moment the admin saves) ──

export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  return (await readAll()).map(withDefaultImage);
}

export async function getVisibleProducts() {
  return (await getProducts()).filter((p) => !p.hidden);
}

export async function findVisibleProduct(slug: string) {
  return (await getVisibleProducts()).find((p) => p.slug === slug);
}

// ── Reads for checkout and the admin (always fresh, exactly as saved) ──

export async function readProducts(): Promise<Product[]> {
  return readAll();
}

export async function readProduct(slug: string) {
  return (await readAll()).find((p) => p.slug === slug);
}

// ── Writes ──

export function upsertProduct(product: Product, originalSlug?: string) {
  return withLock(async () => {
    const list = await readAll();
    const key = originalSlug ?? product.slug;
    const exists = list.some((p) => p.slug === key);
    await writeAll(exists ? list.map((p) => (p.slug === key ? product : p)) : [product, ...list]);
    return product;
  });
}

export function removeProduct(slug: string) {
  return withLock(async () => {
    const list = await readAll();
    await writeAll(list.filter((p) => p.slug !== slug));
  });
}
