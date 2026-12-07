import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { categories } from "@/config/store";
import { getVisibleProducts } from "@/lib/server/products-db";
import { ProductCard } from "@/components/ProductCard";

export const metadata: Metadata = { title: "Shop" };

const sorts = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
} as const;

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12 text-stone-500">Loading products…</div>}>
      <ShopContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ShopContent({ searchParams }: { searchParams: PageProps<"/shop">["searchParams"] }) {
  const params = await searchParams;
  const category = typeof params.category === "string" ? params.category : undefined;
  const sort = (typeof params.sort === "string" && params.sort in sorts ? params.sort : "featured") as keyof typeof sorts;

  const products = await getVisibleProducts();
  let list = category ? products.filter((p) => p.category === category) : [...products];
  if (sort === "price-asc") list = list.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") list = list.sort((a, b) => b.price - a.price);

  const title = categories.find((c) => c.id === category)?.name ?? "All products";
  const href = (next: { category?: string; sort?: string }) => {
    const q = new URLSearchParams();
    const c = "category" in next ? next.category : category;
    const s = next.sort ?? sort;
    if (c) q.set("category", c);
    if (s !== "featured") q.set("sort", s);
    const str = q.toString();
    return str ? `/shop?${str}` : "/shop";
  };

  const pill = (active: boolean) =>
    `rounded-full border px-4 py-2 text-sm font-medium ${
      active ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 text-stone-700 hover:border-stone-900"
    }`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="font-serif text-2xl font-semibold sm:text-4xl">{title}</h1>
      <p className="mt-2 text-stone-600">
        {list.length} product{list.length === 1 ? "" : "s"}
      </p>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Link href={href({ category: undefined })} className={pill(!category)}>
            All
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={href({ category: c.id })} className={pill(category === c.id)}>
              {c.name}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {Object.entries(sorts).map(([id, label]) => (
            <Link
              key={id}
              href={href({ sort: id })}
              className={sort === id ? "font-semibold text-stone-900 underline underline-offset-4" : "text-stone-500 hover:text-stone-900"}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 md:grid-cols-4 lg:grid-cols-5 lg:gap-7">
        {list.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>
    </div>
  );
}
