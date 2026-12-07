// Loads demo products live from the Fake Store API (https://fakestoreapi.com), a free practice
// API. Used when `productSource` in src/config/store.ts is "fakestore". Nothing is saved locally:
// the list is fetched on the server, cached for about an hour, and photos load straight from
// fakestoreapi.com in the shopper's browser.

import { cacheLife } from "next/cache";
import type { CategoryId } from "@/config/store";
import type { Product } from "@/data/products";

type ApiProduct = {
  id: number;
  title: string;
  price: number; // US dollars
  description: string;
  category: string;
  image: string;
  rating?: { rate: number; count: number };
};

// Prices are converted from dollars at this rate and rounded up to the nearest ₦500.
const NAIRA_PER_DOLLAR = 1500;

// Clothing, plus a backpack and a ring for Accessories. The API's electronics are skipped.
const PICK = [2, 3, 4, 15, 16, 17, 18, 20, 1, 7];
const CATEGORY: Record<string, CategoryId> = { "men's clothing": "men", "women's clothing": "women", jewelery: "accessories" };
const ACCESSORY_IDS = new Set([1]); // the backpack is listed as men's clothing in the API

// Colour options. The API has one photo per product, so extra colours recolour that photo with a
// CSS filter (the photos have transparent backgrounds, so only the item changes colour).
// Swatches were measured from the recoloured photos. [name, swatch, filter]; first = real colour.
const COLORS: Record<number, [string, string, string?][]> = {
  2: [["Grey", "#b8b8b8"], ["Ice blue", "#a8c0d8", "sepia(1) saturate(3) hue-rotate(172deg) brightness(0.85)"], ["Blush", "#f0c0c0", "sepia(1) saturate(3) hue-rotate(-72deg) brightness(0.9)"]],
  3: [["Khaki", "#a89078"], ["Olive", "#90a878", "hue-rotate(45deg) saturate(1.2)"], ["Rust", "#d89078", "hue-rotate(-15deg) saturate(1.8)"]],
  4: [["Navy", "#486078"], ["Wine", "#784848", "hue-rotate(121deg)"], ["Forest green", "#306048", "hue-rotate(-74deg)"]],
  15: [["Purple", "#301848"], ["Navy", "#001848", "hue-rotate(-48deg)"], ["Burgundy", "#481818", "hue-rotate(70deg)"]],
  16: [["Black", "#303030"], ["Brown", "#604830", "sepia(1) saturate(1.6) hue-rotate(-13deg) brightness(1.6)"], ["Burgundy", "#904860", "sepia(1) saturate(3) hue-rotate(-78deg) brightness(1.5)"]],
  17: [["Navy", "#183048"], ["Red", "#702020", "hue-rotate(136deg) saturate(1.3)"], ["Green", "#004828", "hue-rotate(-79deg)"]],
  18: [["White", "#f0f0f0"], ["Blush pink", "#f0c0d8", "sepia(1) saturate(6) hue-rotate(-78deg) brightness(0.95)"], ["Sky blue", "#a8d8f0", "sepia(1) saturate(6) hue-rotate(162deg) brightness(0.92)"]],
  20: [["Plum", "#603060"], ["Teal", "#184848", "hue-rotate(-119deg)"], ["Wine", "#603030", "hue-rotate(41deg)"]],
  1: [["Navy", "#303048"], ["Forest green", "#183030", "hue-rotate(-78deg)"], ["Mustard", "#907818", "hue-rotate(187deg) saturate(2.4) brightness(2)"]],
  7: [["Silver", "#c0c0c0"], ["Gold", "#f0d878", "sepia(1) saturate(2) hue-rotate(0deg) brightness(0.95)"], ["Rose gold", "#f0c0a8", "sepia(1) saturate(1.6) hue-rotate(-42deg) brightness(0.97)"]],
};

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50);

function toProduct(p: ApiProduct): Product {
  const category = ACCESSORY_IDS.has(p.id) ? "accessories" : (CATEGORY[p.category] ?? "accessories");
  const clothing = category !== "accessories";
  return {
    slug: slugify(p.title),
    name: p.title.trim().replace(/\s+/g, " ").slice(0, 80),
    price: Math.ceil((p.price * NAIRA_PER_DOLLAR) / 500) * 500,
    category,
    description: p.description.trim().slice(0, 500),
    sizes: clothing ? ["S", "M", "L", "XL"] : undefined,
    badge: (p.rating?.rate ?? 0) >= 4.5 ? "Top rated" : undefined,
    stock: Math.max(3, Math.round((p.rating?.count ?? 60) / 20)),
    image: p.image,
    colors: COLORS[p.id]?.map(([name, swatch, imageFilter]) => ({
      id: slugify(name),
      name,
      swatch,
      image: p.image,
      imageFilter,
    })),
    palette: ["#e7e5e4", "#a8a29e"],
  };
}

// Returns null if the API can't be reached, so the caller can fall back.
export async function fetchFakeStoreProducts(): Promise<Product[] | null> {
  "use cache";
  try {
    const res = await fetch("https://fakestoreapi.com/products", {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Fake Store API answered ${res.status}`);
    const all = (await res.json()) as ApiProduct[];
    const byId = new Map(all.map((p) => [p.id, p]));
    const products = PICK.map((id) => byId.get(id)).filter((p): p is ApiProduct => !!p).map(toProduct);
    if (products.length === 0) throw new Error("Fake Store API returned no matching products");
    cacheLife("hours"); // refreshed about once an hour
    return products;
  } catch (err) {
    console.error("[fakestore] Could not load products:", err);
    cacheLife("minutes"); // try again soon
    return null;
  }
}
