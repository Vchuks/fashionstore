import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { productsEditable, readProduct } from "@/lib/server/products-db";
import { ApiSourceNotice } from "@/components/admin/ApiSourceNotice";
import { ProductForm } from "@/components/admin/ProductForm";

type Props = PageProps<"/admin/products/[slug]">;

export default function EditProductPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading product…</p>}>
      <EditProduct params={params} />
    </Suspense>
  );
}

async function EditProduct({ params }: { params: Props["params"] }) {
  await requireAdmin();
  const { slug } = await params;
  const p = await readProduct(slug);
  if (!p) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/admin/products" className="text-sm text-stone-600 hover:underline">
          ← All products
        </Link>
        {!p.hidden && (
          <Link href={`/product/${p.slug}`} target="_blank" className="text-sm font-medium text-stone-600 hover:underline">
            View in shop ↗
          </Link>
        )}
      </div>
      <h1 className="font-serif text-2xl font-semibold sm:text-3xl">Edit {p.name}</h1>
      {!productsEditable ? (
        <ApiSourceNotice />
      ) : (
      <ProductForm
        originalSlug={p.slug}
        initial={{
          name: p.name,
          category: p.category,
          price: String(p.price),
          compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : "",
          stock: String(p.stock),
          description: p.description,
          badge: p.badge ?? "",
          sizes: p.sizes?.join(", ") ?? "",
          hidden: !!p.hidden,
          image: p.image,
          colors: p.colors?.map((c) => ({ id: c.id, name: c.name, swatch: c.swatch, image: c.image, imageFilter: c.imageFilter })) ?? [],
        }}
      />
      )}
    </div>
  );
}
