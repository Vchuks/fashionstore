"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { readLastOrderRaw, parseOrder, variantLabel } from "@/lib/order";
import { formatNaira } from "@/lib/format";
import { store } from "@/config/store";
import { useHydrated } from "@/store/cart";

const noopSubscribe = () => () => {};

export default function OrderSuccessPage() {
  const hydrated = useHydrated();
  const raw = useSyncExternalStore(noopSubscribe, readLastOrderRaw, () => null);
  const order = useMemo(() => parseOrder(raw), [raw]);

  if (!hydrated) return <div className="mx-auto max-w-3xl px-4 py-16 text-stone-500">Loading…</div>;

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-serif text-2xl font-semibold sm:text-3xl">Thank you!</h1>
        <p className="mt-3 text-stone-600">We couldn&apos;t find your order details on this device, but we&apos;ll be in touch.</p>
        <Link href="/shop" className="mt-8 inline-block rounded-full bg-stone-900 px-6 py-3 font-semibold text-white">
          Back to the shop
        </Link>
      </div>
    );
  }

  const heading =
    order.paymentMethod === "whatsapp" ? "Order sent on WhatsApp" : "Thank you, your order is confirmed";
  const note =
    order.paymentMethod === "whatsapp"
      ? `We've opened WhatsApp with your order. Send the message and ${store.name} will confirm payment details with you.`
      : order.paymentMethod === "demo"
        ? "This was a demo checkout, so no money was charged."
        : order.paymentVerified
          ? "Your payment was confirmed by Paystack. A receipt has been sent to your email."
          : "Your payment went through. We're confirming it with Paystack and will message you shortly.";

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <div className="rounded-3xl bg-green-50 p-8 text-center">
        <p className="text-4xl" aria-hidden="true">✓</p>
        <h1 className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">{heading}</h1>
        <p className="mt-3 text-stone-700">{note}</p>
        <p className="mt-4 text-sm text-stone-500">
          Order reference: <span className="font-mono font-semibold text-stone-900">{order.reference}</span>
        </p>
      </div>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        <div>
          <h2 className="font-semibold">Delivery</h2>
          <p className="mt-2 text-sm text-stone-600">
            {order.customer.name}
            <br />
            {order.customer.phone}
            <br />
            {order.customer.address}
            <br />
            {order.zone.name}: {order.zone.eta}
          </p>
        </div>
        <div>
          <h2 className="font-semibold">Summary</h2>
          <ul className="mt-2 space-y-1 text-sm text-stone-600">
            {order.items.map((i) => (
              <li key={`${i.slug}-${i.size}-${i.color}`} className="flex justify-between">
                <span>
                  {i.quantity} × {i.name}
                  {variantLabel(i) ? ` (${variantLabel(i)})` : ""}
                </span>
                <span>{formatNaira(i.price * i.quantity)}</span>
              </li>
            ))}
            <li className="flex justify-between">
              <span>Delivery</span>
              <span>{order.delivery === 0 ? "Free" : formatNaira(order.delivery)}</span>
            </li>
            <li className="flex justify-between border-t border-stone-200 pt-2 font-semibold text-stone-900">
              <span>Total</span>
              <span>{formatNaira(order.total)}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-10 text-center">
        <Link href="/shop" className="rounded-full bg-stone-900 px-6 py-3 font-semibold text-white hover:bg-stone-700">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
