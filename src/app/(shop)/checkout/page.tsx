"use client";

import { useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { store } from "@/config/store";
import { useCart, cartSubtotal, cartKey, useHydrated } from "@/store/cart";
import { formatNaira } from "@/lib/format";
import { orderToWhatsAppText, saveLastOrder, variantLabel, type Order, type NewOrderRequest, type PaymentMethod } from "@/lib/order";

type PaystackTransaction = { reference: string };
type PaystackPopInstance = {
  newTransaction: (options: {
    key: string;
    email: string;
    amount: number; // kobo
    currency?: string;
    reference?: string;
    metadata?: Record<string, unknown>;
    onSuccess: (t: PaystackTransaction) => void;
    onCancel?: () => void;
    onError?: (e: { message?: string }) => void;
  }) => void;
};
declare global {
  interface Window {
    PaystackPop?: new () => PaystackPopInstance;
  }
}

const PAYSTACK_KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? "";

type Form = { name: string; email: string; phone: string; address: string; notes: string; zone: string };
type Errors = Partial<Record<keyof Form, string>>;

function validate(f: Form): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = "Enter your full name.";
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Enter a valid email address.";
  if (!/^(\+?234|0)[789][01]\d{8}$/.test(f.phone.replace(/[\s-]/g, ""))) e.phone = "Enter a Nigerian phone number, e.g. 0803 123 4567.";
  if (!f.zone) e.zone = "Choose a delivery option.";
  if (f.zone !== "pickup" && f.address.trim().length < 8) e.address = "Enter your full delivery address.";
  return e;
}

export default function CheckoutPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { items, clear } = useCart();
  const [form, setForm] = useState<Form>({ name: "", email: "", phone: "", address: "", notes: "", zone: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "paying" | "verifying">("idle");
  const [message, setMessage] = useState("");

  if (!hydrated) return <div className="mx-auto max-w-5xl px-4 py-16 text-stone-500">Loading checkout…</div>;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center">
        <h1 className="font-serif text-2xl font-semibold sm:text-3xl">Your cart is empty</h1>
        <Link href="/shop" className="mt-6 inline-block rounded-full bg-stone-900 px-6 py-3 font-semibold text-white">
          Go to the shop
        </Link>
      </div>
    );
  }

  const zone = store.deliveryZones.find((z) => z.id === form.zone);
  const subtotal = cartSubtotal(items);
  const freeDelivery = store.freeDeliveryThreshold > 0 && subtotal >= store.freeDeliveryThreshold;
  const delivery = zone ? (freeDelivery ? 0 : zone.fee) : 0;
  const total = subtotal + delivery;

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  // Saves the order on the server, which recalculates prices and returns the official total.
  async function createOrder(paymentMethod: PaymentMethod): Promise<Order | null> {
    const payload: NewOrderRequest = {
      customer: {
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: form.address,
        notes: form.notes || undefined,
      },
      zoneId: form.zone,
      items: items.map((i) => ({ slug: i.slug, size: i.size, color: i.color, quantity: i.quantity })),
      paymentMethod,
    };
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setMessage(data.error ?? "We couldn't place your order. Please try again.");
        return null;
      }
      return data.order;
    } catch {
      setMessage("Network problem. Please check your connection and try again.");
      return null;
    }
  }

  function finish(order: Order) {
    saveLastOrder(order);
    clear();
    router.push("/order/success");
  }

  function check() {
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length) {
      setMessage("Please fix the highlighted fields.");
      return false;
    }
    setMessage("");
    return true;
  }

  async function verify(order: Order): Promise<Order> {
    try {
      const res = await fetch(`/api/paystack/verify?reference=${encodeURIComponent(order.reference)}`);
      const data = (await res.json()) as { order?: Order };
      return data.order ?? order;
    } catch {
      return order;
    }
  }

  async function payWithPaystack() {
    if (!check()) return;

    // Demo mode: no Paystack key configured yet, so the server records a simulated payment.
    if (!PAYSTACK_KEY) {
      setStatus("paying");
      const order = await createOrder("demo");
      if (order) finish(order);
      else setStatus("idle");
      return;
    }

    if (!window.PaystackPop) {
      setMessage("The payment window is still loading. Please try again in a moment.");
      return;
    }
    setStatus("paying");
    const order = await createOrder("paystack");
    if (!order) {
      setStatus("idle");
      return;
    }
    new window.PaystackPop().newTransaction({
      key: PAYSTACK_KEY,
      email: order.customer.email,
      amount: order.total * 100, // the server's total, in kobo
      currency: "NGN",
      reference: order.reference,
      metadata: { name: order.customer.name, phone: order.customer.phone, delivery_zone: order.zone.name },
      onSuccess: async () => {
        setStatus("verifying");
        finish(await verify(order));
      },
      onCancel: () => {
        setStatus("idle");
        setMessage("Payment was cancelled. Your cart is still saved.");
      },
      onError: (err) => {
        setStatus("idle");
        setMessage(err?.message ?? "Something went wrong with the payment. Please try again.");
      },
    });
  }

  async function orderOnWhatsApp() {
    if (!check()) return;
    // Open the tab straight away (browsers block pop-ups opened after a network wait).
    const tab = window.open("", "_blank");
    setStatus("paying");
    const order = await createOrder("whatsapp");
    if (!order) {
      tab?.close();
      setStatus("idle");
      return;
    }
    const url = `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(orderToWhatsAppText(order, store.name))}`;
    if (tab) tab.location.href = url;
    else window.location.href = url;
    finish(order);
  }

  const input = (key: keyof Form) =>
    `mt-1 w-full rounded-xl border px-4 py-3 outline-none focus:ring-2 focus:ring-stone-900 ${
      errors[key] ? "border-red-500" : "border-stone-300"
    }`;
  const busy = status !== "idle";

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      {PAYSTACK_KEY && <Script src="https://js.paystack.co/v2/inline.js" strategy="afterInteractive" />}
      <h1 className="font-serif text-2xl font-semibold sm:text-4xl">Checkout</h1>

      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_340px]">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            payWithPaystack();
          }}
          className="space-y-5"
        >
          <h2 className="text-lg font-semibold">Contact details</h2>
          <div>
            <label htmlFor="name" className="text-sm font-medium">Full name</label>
            <input id="name" autoComplete="name" value={form.name} onChange={set("name")} className={input("name")} aria-invalid={!!errors.name} aria-describedby="name-err" />
            {errors.name && <p id="name-err" className="mt-1 text-sm text-red-600">{errors.name}</p>}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="email" className="text-sm font-medium">Email</label>
              <input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} className={input("email")} aria-invalid={!!errors.email} aria-describedby="email-err" />
              {errors.email && <p id="email-err" className="mt-1 text-sm text-red-600">{errors.email}</p>}
            </div>
            <div>
              <label htmlFor="phone" className="text-sm font-medium">Phone (WhatsApp)</label>
              <input id="phone" type="tel" autoComplete="tel" placeholder="0803 123 4567" value={form.phone} onChange={set("phone")} className={input("phone")} aria-invalid={!!errors.phone} aria-describedby="phone-err" />
              {errors.phone && <p id="phone-err" className="mt-1 text-sm text-red-600">{errors.phone}</p>}
            </div>
          </div>

          <h2 className="pt-4 text-lg font-semibold">Delivery</h2>
          <div>
            <label htmlFor="zone" className="text-sm font-medium">Delivery area</label>
            <select id="zone" value={form.zone} onChange={set("zone")} className={input("zone")} aria-invalid={!!errors.zone} aria-describedby="zone-err">
              <option value="">Choose where we should deliver</option>
              {store.deliveryZones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}: {z.fee === 0 || freeDelivery ? "Free" : formatNaira(z.fee)} ({z.eta})
                </option>
              ))}
            </select>
            {errors.zone && <p id="zone-err" className="mt-1 text-sm text-red-600">{errors.zone}</p>}
          </div>
          {form.zone !== "pickup" && (
            <div>
              <label htmlFor="address" className="text-sm font-medium">Delivery address</label>
              <textarea id="address" rows={3} autoComplete="street-address" placeholder="House number, street, area, nearest landmark" value={form.address} onChange={set("address")} className={input("address")} aria-invalid={!!errors.address} aria-describedby="address-err" />
              {errors.address && <p id="address-err" className="mt-1 text-sm text-red-600">{errors.address}</p>}
            </div>
          )}
          <div>
            <label htmlFor="notes" className="text-sm font-medium">Order notes (optional)</label>
            <textarea id="notes" rows={2} placeholder="e.g. Call before delivery" value={form.notes} onChange={set("notes")} className={input("notes")} />
          </div>

          {message && (
            <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {message}
            </p>
          )}

          <div className="space-y-3 pt-2">
            <button type="submit" disabled={busy} className="w-full rounded-full bg-stone-900 px-6 py-4 font-semibold text-white hover:bg-stone-700 disabled:opacity-60">
              {status === "paying" ? "Processing payment…" : status === "verifying" ? "Confirming payment…" : `Pay ${formatNaira(total)}`}
            </button>
            <button type="button" onClick={orderOnWhatsApp} disabled={busy} className="w-full rounded-full border border-green-600 px-6 py-4 font-semibold text-green-700 hover:bg-green-50 disabled:opacity-60">
              Or send this order on WhatsApp
            </button>
            <p className="text-center text-xs text-stone-500">
              {PAYSTACK_KEY
                ? "Payments are processed securely by Paystack: card, bank transfer or USSD."
                : "Demo mode: no Paystack key is set, so payment is simulated."}
            </p>
          </div>
        </form>

        <aside className="h-fit rounded-2xl bg-stone-50 p-6">
          <h2 className="font-semibold">Order summary</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {items.map((i) => (
              <li key={cartKey(i)} className="flex justify-between gap-3">
                <span>
                  {i.quantity} × {i.name}
                  {(i.size || i.colorName) && (
                    <span className="text-stone-500"> ({variantLabel({ size: i.size, color: i.colorName })})</span>
                  )}
                </span>
                <span className="font-medium">{formatNaira(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2 border-t border-stone-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Subtotal</dt>
              <dd>{formatNaira(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-600">Delivery</dt>
              <dd>{!zone ? "Choose an area" : delivery === 0 ? "Free" : formatNaira(delivery)}</dd>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatNaira(total)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
