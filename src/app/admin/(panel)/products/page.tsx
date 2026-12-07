import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { productsEditable, readProducts } from "@/lib/server/products-db";
import { withDefaultImage } from "@/data/products";
import { categories } from "@/config/store";
import { formatNaira } from "@/lib/format";
import { ProductImage } from "@/components/ProductImage";
import { toggleHiddenAction } from "../../product-actions";
import { ApiSourceNotice } from "@/components/admin/ApiSourceNotice";

export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading products…</p>}>
      <ProductList searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductList({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  await requireAdmin();
  const params = await searchParams;
  const saved = typeof params.saved === "string" ? params.saved : "";
  const deleted = typeof params.deleted === "string" ? params.deleted : "";
  const products = (await readProducts()).map(withDefaultImage);
  const outOfStock = products.filter((p) => p.stock === 0 && !p.hidden).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold sm:text-3xl">Products</h1>
          <p className="text-stone-600">
            {products.length} products
            {outOfStock > 0 && <span className="text-red-700"> · {outOfStock} out of stock</span>}
          </p>
        </div>
        {productsEditable && (
          <Link href="/admin/products/new" className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-700">
            + Add product
          </Link>
        )}
      </div>

      {!productsEditable && <ApiSourceNotice />}

      {saved && (
        <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">
          Saved <strong>{saved}</strong>. The shop is updated.
        </p>
      )}
      {deleted && (
        <p role="status" className="rounded-xl bg-stone-200 px-4 py-3 text-sm text-stone-800">
          Deleted <strong>{deleted}</strong>.
        </p>
      )}

      {products.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-stone-500">No products yet. Add your first one.</p>
      ) : (
        <ul className="divide-y divide-stone-100 rounded-2xl bg-white">
          {products.map((p) => (
            <li key={p.slug} className={`flex items-center gap-3 p-3 sm:gap-4 sm:p-4 ${p.hidden ? "opacity-60" : ""}`}>
              <Link
                href={productsEditable ? `/admin/products/${p.slug}` : `/product/${p.slug}`}
                className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-stone-100"
              >
                <ProductImage name={p.name} image={p.image} palette={p.palette} />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={productsEditable ? `/admin/products/${p.slug}` : `/product/${p.slug}`} className="font-medium hover:underline">
                  {p.name}
                </Link>
                <p className="text-sm text-stone-600">
                  {formatNaira(p.price)} · {categories.find((c) => c.id === p.category)?.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      p.stock === 0 ? "bg-red-100 text-red-800" : p.stock <= 5 ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-700"
                    }`}
                  >
                    {p.stock === 0 ? "Out of stock" : `${p.stock} in stock`}
                  </span>
                  {p.hidden && <span className="rounded-full bg-stone-800 px-2 py-0.5 font-medium text-white">Hidden</span>}
                  {p.colors?.map((c) => (
                    <span key={c.id} title={c.name} className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ backgroundColor: c.swatch }} />
                  ))}
                  {p.sizes && <span className="text-stone-500">{p.sizes.join(" · ")}</span>}
                </div>
              </div>
              {productsEditable && (
              <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                <form action={toggleHiddenAction}>
                  <input type="hidden" name="slug" value={p.slug} />
                  <button type="submit" className="w-full rounded-full border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:border-stone-900">
                    {p.hidden ? "Show" : "Hide"}
                  </button>
                </form>
                <Link href={`/admin/products/${p.slug}`} className="rounded-full bg-stone-900 px-3 py-1.5 text-center text-xs font-semibold text-white hover:bg-stone-700">
                  Edit
                </Link>
              </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
