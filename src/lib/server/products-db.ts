// Server-only product storage, edited from /admin/products.
//
// DEMO STORAGE: like orders, products are saved in .data/products.json and uploaded photos
// in .data/uploads/. Until the owner saves for the first time, the starting catalogue in
// src/data/products.ts is used. On hosts with a read-only disk (e.g. Vercel) changes are
// kept in memory only. For a real client, use a database (Supabase/MongoDB) and an image
// host (Cloudinary, Supabase Storage); only this file and media-store.ts need to change.
//
// When `productSource` in src/config/store.ts is "fakestore", products come live from the
// Fake Store API instead (see fakestore.ts) and can't be edited in the admin.

import { promises as fs } from "node:fs";
import path from "node:path";
import { cacheTag } from "next/cache";
import { seedProducts, withDefaultImage, type Product } from "@/data/products";
import { store } from "@/config/store";
import { fetchFakeStoreProducts } from "./fakestore";

// False when products come from the Fake Store API: the admin shows them read-only.
export const productsEditable = store.productSource === "local";

// The API products, or the starting catalogue if the API can't be reached.
async function apiProducts() {
  return (await fetchFakeStoreProducts()) ?? seedProducts;
}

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
  if (!productsEditable) return (await apiProducts()).map(withDefaultImage);
  return getLocalProducts();
}

async function getLocalProducts(): Promise<Product[]> {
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
  return productsEditable ? readAll() : apiProducts();
}

export async function readProduct(slug: string) {
  return (await readProducts()).find((p) => p.slug === slug);
}

// ── Writes ──

export function upsertProduct(product: Product, originalSlug?: string) {
  if (!productsEditable) throw new Error("Products come from the Fake Store API and can't be edited.");
  return withLock(async () => {
    const list = await readAll();
    const key = originalSlug ?? product.slug;
    const exists = list.some((p) => p.slug === key);
    await writeAll(exists ? list.map((p) => (p.slug === key ? product : p)) : [product, ...list]);
    return product;
  });
}

export function removeProduct(slug: string) {
  if (!productsEditable) throw new Error("Products come from the Fake Store API and can't be edited.");
  return withLock(async () => {
    const list = await readAll();
    await writeAll(list.filter((p) => p.slug !== slug));
  });
}
