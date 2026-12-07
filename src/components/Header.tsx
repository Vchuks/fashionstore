"use client";

import Link from "next/link";
import { store, categories } from "@/config/store";
import { useCart, cartCount, useHydrated } from "@/store/cart";

export function Header() {
  const items = useCart((s) => s.items);
  const hydrated = useHydrated();
  const count = hydrated ? cartCount(items) : 0;

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
      {store.demoNotice && (
        <div className="bg-stone-900 px-4 py-2 text-center text-xs text-stone-100">{store.demoNotice}</div>
      )}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="font-serif text-2xl font-semibold tracking-tight text-stone-900">
          {store.name}
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-stone-600 md:flex">
          <Link href="/shop" className="hover:text-stone-900">
            Shop all
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={`/shop?category=${c.id}`} className="hover:text-stone-900">
              {c.name}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/shop" className="rounded-full px-3 py-2 text-sm font-medium text-stone-600 md:hidden">
            Shop
          </Link>
          <Link
            href="/cart"
            className="relative rounded-full bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-700"
            aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
          >
            Cart
            <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-xs text-stone-900">
              {count}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
