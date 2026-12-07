"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { PRODUCTS_TAG, productsEditable, readProduct, readProducts, removeProduct, upsertProduct } from "@/lib/server/products-db";
import { savePhoto } from "@/lib/server/media-store";
import { categories } from "@/config/store";
import { isSafeImageFilter, type Product, type ProductColor } from "@/data/products";

// What the form shows again if saving fails (photos have to be chosen again).
export type ProductDraft = {
  name: string;
  category: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  description: string;
  badge: string;
  sizes: string;
  hidden: boolean;
  image?: string;
  colors: { id: string; name: string; swatch: string; image?: string; imageFilter?: string }[];
};

export type ProductFormState = { error?: string; draft?: ProductDraft; attempt: number };

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // Ọ → o, à → a
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "item";

function unique(base: string, taken: Set<string>) {
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const isFile = (v: FormDataEntryValue | null): v is File => typeof v === "object" && v !== null && v.size > 0;

export async function saveProductAction(prev: ProductFormState, fd: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const attempt = prev.attempt + 1;
  if (!productsEditable) return { error: "Products come from the Fake Store API, so they can't be edited here.", attempt };
  const originalSlug = text(fd, "originalSlug") || undefined;

  // Colour rows arrive as parallel lists, one entry per row.
  const colorNames = fd.getAll("colorName").map(String);
  const colorSwatches = fd.getAll("colorSwatch").map(String);
  const colorIds = fd.getAll("colorId").map(String);
  const colorExisting = fd.getAll("colorExisting").map(String);
  const colorFilters = fd.getAll("colorFilter").map(String);
  const colorFiles = fd.getAll("colorImage");

  const draft: ProductDraft = {
    name: text(fd, "name"),
    category: text(fd, "category"),
    price: text(fd, "price"),
    compareAtPrice: text(fd, "compareAtPrice"),
    stock: text(fd, "stock"),
    description: text(fd, "description"),
    badge: text(fd, "badge"),
    sizes: text(fd, "sizes"),
    hidden: fd.get("hidden") === "on",
    image: text(fd, "imageExisting") || undefined,
    colors: colorNames.map((name, i) => ({
      id: colorIds[i] ?? "",
      name: name.trim(),
      swatch: /^#[0-9a-f]{6}$/i.test(colorSwatches[i] ?? "") ? colorSwatches[i] : "#57534e",
      image: colorExisting[i] || undefined,
      imageFilter: colorFilters[i] && isSafeImageFilter(colorFilters[i]) ? colorFilters[i] : undefined,
    })),
  };
  const fail = (error: string): ProductFormState => ({ error, draft, attempt });

  // ── Check the details ──
  if (!draft.name) return fail("Please enter a product name.");
  if (draft.name.length > 80) return fail("The name is too long (80 characters max).");
  if (!categories.some((c) => c.id === draft.category)) return fail("Choose a category.");
  const price = Number(draft.price);
  if (!Number.isInteger(price) || price <= 0) return fail("Enter the price in naira as a whole number, e.g. 25000.");
  let compareAtPrice: number | undefined;
  if (draft.compareAtPrice) {
    compareAtPrice = Number(draft.compareAtPrice);
    if (!Number.isInteger(compareAtPrice) || compareAtPrice <= price) {
      return fail("The 'was' price must be higher than the price (or leave it empty).");
    }
  }
  const stock = Number(draft.stock);
  if (!Number.isInteger(stock) || stock < 0) return fail("Enter how many are in stock (0 or more).");
  if (draft.badge.length > 20) return fail("Keep the badge short (20 characters max), e.g. New or Bestseller.");
  const sizes = [...new Set(draft.sizes.split(",").map((s) => s.trim()).filter(Boolean))];
  if (sizes.some((s) => s.length > 12)) return fail("Each size should be short, e.g. S, M, L or 42.");

  const existing = originalSlug ? await readProduct(originalSlug) : undefined;
  if (originalSlug && !existing) return fail("This product no longer exists. It may have been deleted.");

  // ── Photos ──
  let image = draft.image;
  const mainFile = fd.get("image");
  if (isFile(mainFile)) {
    const saved = await savePhoto(mainFile);
    if ("error" in saved) return fail(saved.error);
    image = saved.url;
  }

  const colors: ProductColor[] = [];
  const usedIds = new Set<string>();
  for (let i = 0; i < draft.colors.length; i++) {
    const row = draft.colors[i];
    if (!row.name) {
      if (isFile(colorFiles[i])) return fail("Give every colour a name, e.g. Navy.");
      continue; // empty row
    }
    let rowImage = row.image;
    let imageFilter = row.imageFilter;
    const file = colorFiles[i];
    if (isFile(file)) {
      const saved = await savePhoto(file);
      if ("error" in saved) return fail(saved.error);
      rowImage = saved.url;
      imageFilter = undefined; // a real photo for this colour replaces the recolouring
    }
    const id = row.id && !usedIds.has(row.id) ? row.id : unique(slugify(row.name), usedIds);
    usedIds.add(id);
    colors.push({ id, name: row.name, swatch: row.swatch, image: rowImage, imageFilter });
  }
  if (colors.length && !colors[0].image && !image) {
    return fail(`Add a photo for ${colors[0].name}, or a main photo.`);
  }

  // ── Save ──
  const all = await readProducts();
  const slug = existing?.slug ?? unique(slugify(draft.name), new Set(all.map((p) => p.slug)));
  const product: Product = {
    slug,
    name: draft.name,
    price,
    compareAtPrice,
    category: draft.category as Product["category"],
    description: draft.description,
    sizes: sizes.length ? sizes : undefined,
    badge: draft.badge || undefined,
    stock,
    image,
    colors: colors.length ? colors : undefined,
    palette: existing?.palette ?? [colors[0]?.swatch ?? "#57534e", "#d6d3d1"],
    hidden: draft.hidden || undefined,
  };
  await upsertProduct(product, originalSlug);
  updateTag(PRODUCTS_TAG);
  redirect(`/admin/products?saved=${encodeURIComponent(product.name)}`);
}

export async function toggleHiddenAction(fd: FormData) {
  await requireAdmin();
  if (!productsEditable) return;
  const product = await readProduct(text(fd, "slug"));
  if (!product) return;
  await upsertProduct({ ...product, hidden: !product.hidden || undefined }, product.slug);
  updateTag(PRODUCTS_TAG);
}

export async function deleteProductAction(fd: FormData) {
  await requireAdmin();
  if (!productsEditable) redirect("/admin/products");
  const product = await readProduct(text(fd, "slug"));
  if (product) {
    await removeProduct(product.slug);
    updateTag(PRODUCTS_TAG);
  }
  redirect(`/admin/products?deleted=${encodeURIComponent(product?.name ?? "")}`);
}
