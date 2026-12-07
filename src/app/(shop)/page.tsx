import Link from "next/link";
import { store, categories } from "@/config/store";
import { getVisibleProducts } from "@/lib/server/products-db";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { formatNaira } from "@/lib/format";

export default async function Home() {
  const products = await getVisibleProducts();
  const badged = products.filter((p) => p.badge);
  const featured = (badged.length >= 4 ? badged : [...badged, ...products.filter((p) => !p.badge)]).slice(0, 4);
  const hero = products[0];

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:py-16 md:grid-cols-2 md:gap-10 md:py-24">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">New season collection</p>
          <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-6xl">
            {store.tagline}
          </h1>
          <p className="mt-4 max-w-lg text-base text-stone-600 sm:mt-6 sm:text-lg">{store.description}</p>
          <div className="mt-8 flex flex-wrap justify-center md:justify-start gap-3">
            <Link href="/shop" className="rounded-full bg-stone-900 px-6 py-3 font-semibold text-white hover:bg-stone-700">
              Shop the collection
            </Link>
            <a
              href={`https://wa.me/${store.whatsappNumber}`}
              target="_blank"
              rel="noopener"
              className="rounded-full border border-stone-300 px-6 py-3 font-semibold text-stone-900 hover:border-stone-900"
            >
              Order on WhatsApp
            </a>
          </div>
        </div>
        {hero && (
        <Link href={`/product/${hero.slug}`} className="relative mx-auto block aspect-4/5 w-full max-w-[16rem] overflow-hidden rounded-3xl sm:max-w-xs md:max-w-sm">
          <ProductImage name={hero.name} image={hero.image} palette={hero.palette} />
          <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-white/95 p-4">
            <p className="text-sm text-stone-500">Featured</p>
            <p className="font-semibold">
              {hero.name} · {formatNaira(hero.price)}
            </p>
          </div>
        </Link>
        )}
      </section>

      <section className="border-y border-stone-200 bg-stone-50">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-3">
          {[
            ["Delivery across Nigeria", "Same-day delivery on Lagos Island"],
            ["Secure checkout", "Pay by card, bank transfer or USSD with Paystack"],
            ["Easy exchanges", "Swap sizes within 7 days of delivery"],
          ].map(([title, text]) => (
            <div key={title}>
              <p className="font-semibold text-stone-900">{title}</p>
              <p className="text-stone-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex items-end justify-between">
          <h2 className="font-serif text-2xl font-semibold sm:text-3xl">Customer favourites</h2>
          <Link href="/shop" className="text-sm font-semibold underline-offset-4 hover:underline">
            View all
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6 lg:gap-8">
          {featured.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <h2 className="font-serif text-2xl font-semibold sm:text-3xl">Shop by category</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {categories.map((c) => {
            const sample = products.find((p) => p.category === c.id);
            if (!sample) return null;
            return (
              <Link
                key={c.id}
                href={`/shop?category=${c.id}`}
                className="group relative block aspect-4/3 overflow-hidden rounded-2xl"
              >
                <ProductImage
                  name={c.name}
                  image={sample.image}
                  palette={sample.palette}
                  className="transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute bottom-4 left-4 rounded-full shadow bg-white px-4 py-2 font-semibold">{c.name}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
