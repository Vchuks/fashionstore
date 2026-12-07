"use client";

import Link from "next/link";
import { useCart, cartSubtotal, cartKey, useHydrated } from "@/store/cart";
import { formatNaira } from "@/lib/format";
import { ProductImage } from "@/components/ProductImage";
import { store } from "@/config/store";

export default function CartPage() {
  const hydrated = useHydrated();
  const { items, setQuantity, remove } = useCart();

  if (!hydrated) {
    return <div className="mx-auto max-w-4xl px-4 py-16 text-stone-500">Loading your cart…</div>;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center">
        <h1 className="font-serif text-2xl font-semibold sm:text-4xl">Your cart is empty</h1>
        <p className="mt-3 text-stone-600">Find something you love in the shop.</p>
        <Link href="/shop" className="mt-8 inline-block rounded-full bg-stone-900 px-6 py-3 font-semibold text-white">
          Start shopping
        </Link>
      </div>
    );
  }

  const subtotal = cartSubtotal(items);
  const toFree = store.freeDeliveryThreshold - subtotal;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="font-serif text-2xl font-semibold sm:text-4xl">Your cart</h1>

      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_320px]">
        <ul className="divide-y divide-stone-200 border-y border-stone-200">
          {items.map((item) => (
            <li key={cartKey(item)} className="flex gap-4 py-5">
              <Link href={`/product/${item.slug}`} className="h-28 w-24 shrink-0 overflow-hidden rounded-xl">
                <ProductImage name={item.name} image={item.image} palette={item.palette} filter={item.imageFilter} />
              </Link>
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex justify-between gap-4">
                  <div>
                    <Link href={`/product/${item.slug}`} className="font-semibold hover:underline">
                      {item.name}
                    </Link>
                    {(item.size || item.colorName) && (
                      <p className="text-sm text-stone-500">
                        {[item.colorName, item.size && `Size ${item.size}`].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                  <p className="font-semibold">{formatNaira(item.price * item.quantity)}</p>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center rounded-full border border-stone-300 text-sm">
                    <button
                      type="button"
                      className="px-3 py-1.5"
                      onClick={() => setQuantity(cartKey(item), item.quantity - 1)}
                      aria-label={`Decrease quantity of ${item.name}`}
                    >
                      −
                    </button>
                    <span className="w-6 text-center">{item.quantity}</span>
                    <button
                      type="button"
                      className="px-3 py-1.5"
                      onClick={() => setQuantity(cartKey(item), item.quantity + 1)}
                      aria-label={`Increase quantity of ${item.name}`}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(cartKey(item))}
                    className="text-sm text-stone-500 underline-offset-4 hover:text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-2xl bg-stone-50 p-6">
          <div className="flex justify-between">
            <span className="text-stone-600">Subtotal</span>
            <span className="font-semibold">{formatNaira(subtotal)}</span>
          </div>
          <p className="mt-2 text-sm text-stone-500">Delivery is calculated at checkout.</p>
          {store.freeDeliveryThreshold > 0 && (
            <p className="mt-4 rounded-xl bg-white px-4 py-3 text-sm">
              {toFree > 0 ? (
                <>
                  Add <span className="font-semibold">{formatNaira(toFree)}</span> more for free delivery.
                </>
              ) : (
                <span className="font-semibold text-green-700">You qualify for free delivery.</span>
              )}
            </p>
          )}
          <Link
            href="/checkout"
            className="mt-6 block rounded-full bg-stone-900 px-6 py-3 text-center font-semibold text-white hover:bg-stone-700"
          >
            Proceed to checkout
          </Link>
          <Link href="/shop" className="mt-3 block text-center text-sm text-stone-600 hover:underline">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}
