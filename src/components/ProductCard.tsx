import Link from "next/link";
import type { Product } from "@/data/products";
import { formatNaira } from "@/lib/format";
import { ProductImage } from "./ProductImage";
import { QuickAdd } from "./QuickAdd";

export function ProductCard({ product }: { product: Product }) {
  const onSale = product.compareAtPrice && product.compareAtPrice > product.price;
  const href = `/product/${product.slug}`;
  return (
    <div className="group flex h-full flex-col rounded-2xl bg-white p-2 shadow-md ring-1 ring-stone-200/70 transition-shadow hover:shadow-xl sm:p-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-stone-100">
        {/* The image links to the product too; the name link below is the one for keyboard and screen readers */}
        <Link href={href} tabIndex={-1} aria-hidden="true" className="block h-full w-full">
          <ProductImage
            name={product.name}
            image={product.image}
            palette={product.palette}
            className="transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        {product.badge && (
          <span className="pointer-events-none absolute left-2 top-2 rounded-full sm:left-3 sm:top-3 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-stone-900 sm:px-3 sm:text-xs">
            {product.badge}
          </span>
        )}
        {product.stock <= 5 && (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-stone-900/80 px-2.5 py-1 text-[11px] sm:bottom-3 sm:left-3 sm:px-3 sm:text-xs font-medium text-white">
            {product.stock === 0 ? "Sold out" : `Only ${product.stock} left`}
          </span>
        )}
        <QuickAdd product={product} />
      </div>
      <div className="mt-2 px-1 pb-1 sm:mt-3">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-stone-900 sm:text-base">
          <Link href={href} className="hover:underline">
            {product.name}
          </Link>
        </h3>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <p className="text-sm font-semibold text-stone-900 sm:text-base">{formatNaira(product.price)}</p>
          {onSale && (
            <p className="text-xs text-stone-400 line-through sm:text-sm">{formatNaira(product.compareAtPrice!)}</p>
          )}
        </div>
        {product.colors && product.colors.length > 1 && (
          <div className="mt-2 flex items-center gap-1.5" aria-label={`${product.colors.length} colours`}>
            {product.colors.map((c) => (
              <span
                key={c.id}
                title={c.name}
                className="h-3.5 w-3.5 rounded-full border border-black/15"
                style={{ backgroundColor: c.swatch }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
