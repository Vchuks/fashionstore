// Replaces the shop's products with 10 items from the Fake Store API (https://fakestoreapi.com),
// a free practice API. Handy for demos when you don't have a client's products yet.
//
//   npm run import:fakestore
//
// Then restart `npm run dev` so the shop shows them. Your previous products are saved to
// .data/products.backup.json. To go back to the original demo catalogue, delete
// .data/products.json and restart.
//
// Notes: photos load from fakestoreapi.com (not copied into the project), prices are
// converted from US dollars at the rate below and rounded up to the nearest ₦500, and each
// product gets three colour options (see COLORS).

import { promises as fs } from "node:fs";
import path from "node:path";

const NAIRA_PER_DOLLAR = 1500;
// Clothing, plus a backpack and a ring for the Accessories category. Electronics are skipped.
const PICK = [2, 3, 4, 15, 16, 17, 18, 20, 1, 7];
const CATEGORY = { "men's clothing": "men", "women's clothing": "women", jewelery: "accessories" };
const ACCESSORY_IDS = new Set([1]); // the backpack is listed as men's clothing in the API

// Colour options for each product. The API has one photo per product, so the extra colours
// recolour that photo with a CSS filter (the photos have transparent backgrounds, so only the
// item changes colour). Swatches were measured from the recoloured photos.
// [name, swatch, filter]; the first entry is the photo's real colour.
const COLORS = {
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

const FILE = path.join(process.cwd(), ".data", "products.json");
const BACKUP = path.join(process.cwd(), ".data", "products.backup.json");

const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50);

const res = await fetch("https://fakestoreapi.com/products");
if (!res.ok) throw new Error(`Fake Store API answered ${res.status}`);
const all = await res.json();

const taken = new Set();
const products = PICK.map((id) => all.find((p) => p.id === id))
  .filter(Boolean)
  .map((p) => {
    const category = ACCESSORY_IDS.has(p.id) ? "accessories" : CATEGORY[p.category];
    const clothing = category !== "accessories";
    let slug = slugify(p.title);
    while (taken.has(slug)) slug += "-2";
    taken.add(slug);
    return {
      slug,
      name: p.title.trim().replace(/\s+/g, " ").slice(0, 80),
      price: Math.ceil((p.price * NAIRA_PER_DOLLAR) / 500) * 500,
      category,
      description: p.description.trim().slice(0, 500),
      sizes: clothing ? ["S", "M", "L", "XL"] : undefined,
      badge: p.rating?.rate >= 4.5 ? "Top rated" : undefined,
      stock: Math.max(3, Math.round((p.rating?.count ?? 60) / 20)),
      image: p.image,
      colors: (COLORS[p.id] ?? []).map(([name, swatch, imageFilter]) => ({
        id: slugify(name),
        name,
        swatch,
        image: p.image,
        ...(imageFilter ? { imageFilter } : {}),
      })),
      palette: ["#e7e5e4", "#a8a29e"],
    };
  });

await fs.mkdir(path.dirname(FILE), { recursive: true });
try {
  await fs.copyFile(FILE, BACKUP);
  console.log("Saved your previous products to .data/products.backup.json");
} catch {
  // no saved products yet: the original demo catalogue is still in src/data/products.ts
}
await fs.writeFile(FILE, JSON.stringify(products, null, 2), "utf8");

console.log(`Imported ${products.length} products:`);
for (const p of products) {
  const colours = p.colors.map((c) => c.name).join(", ");
  console.log(`  ₦${p.price.toLocaleString("en-NG").padStart(8)}  ${p.category.padEnd(11)}  ${p.name}  [${colours}]`);
}
console.log("\nRestart `npm run dev` to see them in the shop.");
