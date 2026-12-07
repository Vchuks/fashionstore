import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProducts, getVisibleProducts, findVisibleProduct } from "@/lib/server/products-db";
import { categories, store } from "@/config/store";
import { formatNaira } from "@/lib/format";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetail } from "./ProductDetail";

// Pre-builds the starting products; products added later in the admin render on first visit.
export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await findVisibleProduct(slug);
  return product ? { title: product.name, description: product.description } : {};
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10 text-stone-500">Loading product…</div>}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: PageProps<"/product/[slug]">["params"] }) {
  const { slug } = await params;
  const product = await findVisibleProduct(slug);
  if (!product) notFound();
  const products = await getVisibleProducts();
  
  const category = categories.find((c) => c.id === product.category);
  const related = products.filter((p) => p.category === product.category && p.slug !== product.slug).slice(0, 4);
  const onSale = product.compareAtPrice && product.compareAtPrice > product.price;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <nav className="text-sm text-stone-500">
        <Link href="/shop" className="hover:underline">
          Shop
        </Link>{" "}
        /{" "}
        <Link href={`/shop?category=${product.category}`} className="hover:underline">
          {category?.name}
        </Link>
      </nav>

      <ProductDetail
        product={product}
        info={
          <>
            {product.badge && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">{product.badge}</span>
            )}
            <h1 className="mt-3 font-serif text-2xl font-semibold sm:text-4xl">{product.name}</h1>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 sm:mt-4">
              <p className="text-xl font-semibold sm:text-2xl">{formatNaira(product.price)}</p>
              {onSale && (
                <>
                  <p className="text-base text-stone-400 line-through sm:text-lg">{formatNaira(product.compareAtPrice!)}</p>
                  <span className="text-sm font-semibold text-green-700">
                    Save {formatNaira(product.compareAtPrice! - product.price)}
                  </span>
                </>
              )}
            </div>
            <p className="mt-4 text-sm leading-relaxed text-stone-600 sm:mt-6 sm:text-base">{product.description}</p>
          </>
        }
        extra={
          <div className="mt-8 space-y-2 border-t border-stone-200 pt-6 text-sm text-stone-600">
            <p>
              <span className="font-semibold text-stone-900">Delivery:</span> same day on Lagos Island, 1–5 days elsewhere.
            </p>
            <p>
              <span className="font-semibold text-stone-900">Exchanges:</span> swap sizes within 7 days.
            </p>
            <p>
              <span className="font-semibold text-stone-900">Questions?</span>{" "}
              <a
                href={`https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(`Hi, I have a question about the ${product.name}.`)}`}
                target="_blank"
                rel="noopener"
                className="underline underline-offset-4"
              >
                Ask us on WhatsApp
              </a>
            </p>
          </div>
        }
      />

      {related.length > 0 && (
        <section className="mt-14 sm:mt-20">
          <h2 className="font-serif text-xl font-semibold sm:text-2xl">You may also like</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6 lg:gap-8">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
