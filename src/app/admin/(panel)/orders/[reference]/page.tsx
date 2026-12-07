import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { requireAdmin } from "@/lib/server/auth";
import { getOrder } from "@/lib/server/orders-db";
import { ORDER_STATUSES, STATUS_LABELS, type Order } from "@/lib/order";
import { formatNaira } from "@/lib/format";
import { formatDateTime } from "@/lib/dates";
import { store } from "@/config/store";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { updateStatusAction } from "../../../actions";

type Props = PageProps<"/admin/orders/[reference]">;

export default function AdminOrderPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading order…</p>}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

// Turns a Nigerian number like 0803 123 4567 into 2348031234567 for WhatsApp links.
function toWhatsApp(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
}

function customerMessage(o: Order) {
  const first = o.customer.name.split(" ")[0];
  const lines: Record<Order["status"], string> = {
    pending_payment: `Hi ${first}, thanks for your order ${o.reference} from ${store.name} (${formatNaira(o.total)}). Here's how to complete payment:`,
    paid: `Hi ${first}, we've received your payment for order ${o.reference}. We're getting it ready now!`,
    processing: `Hi ${first}, your order ${o.reference} is being packed and will be dispatched soon.`,
    out_for_delivery: `Hi ${first}, your order ${o.reference} is on its way to you. Expected: ${o.zone.eta}.`,
    delivered: `Hi ${first}, your order ${o.reference} has been delivered. Thank you for shopping with ${store.name}!`,
    cancelled: `Hi ${first}, your order ${o.reference} has been cancelled. Please reply if you have any questions.`,
  };
  return lines[o.status];
}

async function OrderDetail({ params }: { params: Props["params"] }) {
  await requireAdmin();
  await io(); // reads the order file at request time
  const { reference } = await params;
  const order = await getOrder(reference);
  if (!order) notFound();

  const wa = `https://wa.me/${toWhatsApp(order.customer.phone)}?text=${encodeURIComponent(customerMessage(order))}`;

  return (
    <div className="space-y-6">
      <Link href="/admin" className="text-sm text-stone-600 hover:underline">
        ← All orders
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-mono text-2xl font-semibold">{order.reference}</h1>
          <p className="text-stone-600">Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-6">
            <h2 className="font-semibold">Items</h2>
            <ul className="mt-4 divide-y divide-stone-100 text-sm">
              {order.items.map((i) => (
                <li key={`${i.slug}-${i.size}-${i.color}`} className="flex justify-between gap-4 py-3">
                  <span>
                    <span className="font-medium">{i.quantity} × {i.name}</span>
                    {i.color && <span className="text-stone-500"> · {i.color}</span>}
                    {i.size && <span className="text-stone-500"> · Size {i.size}</span>}
                    <span className="block text-xs text-stone-500">{formatNaira(i.price)} each</span>
                  </span>
                  <span className="font-medium">{formatNaira(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t border-stone-200 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-stone-600">Subtotal</dt><dd>{formatNaira(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-stone-600">Delivery</dt><dd>{order.delivery === 0 ? "Free" : formatNaira(order.delivery)}</dd></div>
              <div className="flex justify-between pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatNaira(order.total)}</dd></div>
            </dl>
          </section>

          <section className="rounded-2xl bg-white p-6">
            <h2 className="font-semibold">Timeline</h2>
            <ol className="mt-4 space-y-4 border-l-2 border-stone-200 pl-5 text-sm">
              {[...order.history].reverse().map((h, k) => (
                <li key={`${h.at}-${k}`} className="relative">
                  <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ${k === 0 ? "bg-stone-900" : "bg-stone-300"}`} aria-hidden="true" />
                  <p className="font-medium">{STATUS_LABELS[h.status]}</p>
                  <p className="text-xs text-stone-500">{formatDateTime(h.at)}</p>
                  {h.note && <p className="mt-1 text-stone-600">{h.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-6">
            <h2 className="font-semibold">Update status</h2>
            {/* key: remount after each save so the dropdown shows the new status */}
            <form key={`${order.status}-${order.history.length}`} action={updateStatusAction} className="mt-4 space-y-3">
              <input type="hidden" name="reference" value={order.reference} />
              <label htmlFor="status" className="sr-only">New status</label>
              <select id="status" name="status" defaultValue={order.status} className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm">
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
              <label htmlFor="note" className="sr-only">Note (optional)</label>
              <input id="note" name="note" placeholder="Note, e.g. rider name or tracking no." className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm" />
              <button type="submit" className="w-full rounded-full bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-700">
                Save status
              </button>
            </form>
          </section>

          <section className="rounded-2xl bg-white p-6 text-sm">
            <h2 className="font-semibold">Customer</h2>
            <p className="mt-3 font-medium">{order.customer.name}</p>
            <p className="text-stone-600">{order.customer.email}</p>
            <p className="text-stone-600">{order.customer.phone}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={wa} target="_blank" rel="noopener" className="rounded-full bg-green-600 px-4 py-2 font-semibold text-white hover:bg-green-700">
                WhatsApp customer
              </a>
              <a href={`tel:${order.customer.phone.replace(/\s/g, "")}`} className="rounded-full border border-stone-300 px-4 py-2 font-semibold hover:border-stone-900">
                Call
              </a>
            </div>
            <p className="mt-2 text-xs text-stone-500">The WhatsApp message is pre-written for the current status.</p>
          </section>

          <section className="rounded-2xl bg-white p-6 text-sm">
            <h2 className="font-semibold">Delivery</h2>
            <p className="mt-3">{order.customer.address}</p>
            <p className="text-stone-600">{order.zone.name}</p>
            <p className="text-stone-600">ETA: {order.zone.eta}</p>
            {order.customer.notes && (
              <p className="mt-3 rounded-xl bg-amber-50 p-3 text-amber-900">Note: {order.customer.notes}</p>
            )}
          </section>

          <section className="rounded-2xl bg-white p-6 text-sm">
            <h2 className="font-semibold">Payment</h2>
            <p className="mt-3">
              {order.paymentMethod === "paystack" ? "Paystack" : order.paymentMethod === "whatsapp" ? "WhatsApp (manual)" : "Demo payment"}
            </p>
            <p className={order.paymentVerified ? "text-green-700" : "text-stone-600"}>
              {order.paymentVerified
                ? "✓ Verified with Paystack"
                : order.paymentMethod === "whatsapp"
                  ? "Confirm the transfer, then set the status to Paid."
                  : order.paymentMethod === "demo"
                    ? "No money was charged."
                    : "Not yet verified."}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
