import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { requireAdmin } from "@/lib/server/auth";
import { listOrders } from "@/lib/server/orders-db";
import { ORDER_STATUSES, STATUS_LABELS, type Order, type OrderStatus } from "@/lib/order";
import { formatNaira } from "@/lib/format";
import { dayKey, formatDateTime, lastNDays, weekdayLabel } from "@/lib/dates";
import { StatusBadge } from "@/components/admin/StatusBadge";

const REVENUE_STATUSES: OrderStatus[] = ["paid", "processing", "out_for_delivery", "delivered"];
const counts = (o: Order) => REVENUE_STATUSES.includes(o.status);

export default function AdminDashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading orders…</p>}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await requireAdmin();
  await io(); // the dashboard reads the current time and the order file
  const params = await searchParams;
  const statusFilter = typeof params.status === "string" ? params.status : "";
  const q = typeof params.q === "string" ? params.q.trim() : "";

  const orders = await listOrders();
  const paidOrders = orders.filter(counts);
  const revenue = paidOrders.reduce((s, o) => s + o.total, 0);
  const awaiting = orders.filter((o) => o.status === "pending_payment");
  const toFulfil = orders.filter((o) => o.status === "paid" || o.status === "processing");
  const week = lastNDays(7);
  const today = dayKey(week[6]);
  const todayOrders = orders.filter((o) => dayKey(o.createdAt) === today && o.status !== "cancelled");

  // Revenue for the last 7 days (Lagos time)
  const days = week.map((d, i) => {
    const key = dayKey(d);
    const total = paidOrders.filter((o) => dayKey(o.createdAt) === key).reduce((s, o) => s + o.total, 0);
    return { key, label: i === 6 ? "Today" : weekdayLabel(d), total };
  });
  const maxDay = Math.max(...days.map((d) => d.total), 1);

  const needle = q.toLowerCase();
  const filtered = orders.filter(
    (o) =>
      (!statusFilter || o.status === statusFilter) &&
      (!needle ||
        o.reference.toLowerCase().includes(needle) ||
        o.customer.name.toLowerCase().includes(needle) ||
        o.customer.phone.replace(/\s/g, "").includes(needle.replace(/\s/g, ""))),
  );

  const link = (status: string) => {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/admin?${s}` : "/admin";
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Orders</h1>
        <p className="text-stone-600">Track payments, fulfil orders and keep customers updated.</p>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Summary">
        <Stat label="Revenue (paid orders)" value={formatNaira(revenue)} hint={`${paidOrders.length} paid orders`} />
        <Stat label="Orders today" value={String(todayOrders.length)} hint={formatNaira(todayOrders.reduce((s, o) => s + o.total, 0))} />
        <Stat label="To fulfil" value={String(toFulfil.length)} hint="Paid or processing" href={link("paid")} highlight={toFulfil.length > 0} />
        <Stat label="Awaiting payment" value={String(awaiting.length)} hint="Mostly WhatsApp orders" href={link("pending_payment")} />
      </section>

      <section className="rounded-2xl bg-white p-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">Revenue, last 7 days</h2>
          <p className="text-sm text-stone-500">{formatNaira(days.reduce((s, d) => s + d.total, 0))} total</p>
        </div>
        <ol className="mt-6 flex h-44 items-end gap-2 sm:gap-4">
          {days.map((d) => (
            <li key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="text-[11px] font-medium text-stone-500">
                {d.total ? `₦${Math.round(d.total / 1000)}k` : ""}
              </span>
              <div
                className={`w-full max-w-12 rounded-t-lg ${d.label === "Today" ? "bg-stone-900" : "bg-stone-300"}`}
                style={{ height: `${Math.max((d.total / maxDay) * 100, d.total ? 4 : 1)}%` }}
                title={`${d.label}: ${formatNaira(d.total)}`}
              />
              <span className="text-xs text-stone-600">{d.label}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl bg-white">
        <div className="flex flex-col gap-4 border-b border-stone-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <FilterPill href={link("")} active={!statusFilter} label={`All (${orders.length})`} />
            {ORDER_STATUSES.map((s) => (
              <FilterPill
                key={s}
                href={link(s)}
                active={statusFilter === s}
                label={`${STATUS_LABELS[s]} (${orders.filter((o) => o.status === s).length})`}
              />
            ))}
          </div>
          <form action="/admin" className="flex gap-2">
            {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
            <label htmlFor="q" className="sr-only">
              Search orders
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Name, phone or reference"
              className="w-full rounded-full border border-stone-300 px-4 py-2 text-sm lg:w-64"
            />
            <button type="submit" className="rounded-full bg-stone-900 px-4 py-2 text-sm font-semibold text-white">
              Search
            </button>
          </form>
        </div>

        {filtered.length === 0 ? (
          <p className="p-8 text-center text-stone-500">No orders match this filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((o) => (
                  <tr key={o.reference} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${o.reference}`} className="font-mono text-xs font-semibold underline-offset-4 hover:underline">
                        {o.reference}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-stone-600">{formatDateTime(o.createdAt)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.customer.name}</p>
                      <p className="text-xs text-stone-500">{o.zone.name.split(" (")[0]}</p>
                    </td>
                    <td className="px-4 py-3 text-stone-600">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td className="px-4 py-3 text-stone-600">
                      {o.paymentMethod === "paystack" ? "Paystack" : o.paymentMethod === "whatsapp" ? "WhatsApp" : "Demo"}
                      {o.paymentVerified && <span className="ml-1 text-green-700" title="Verified with Paystack">✓</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{formatNaira(o.total)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, hint, href, highlight }: { label: string; value: string; hint: string; href?: string; highlight?: boolean }) {
  const body = (
    <>
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-stone-500">{hint}</p>
    </>
  );
  const cls = `block rounded-2xl bg-white p-5 ${highlight ? "ring-2 ring-amber-400" : ""}`;
  return href ? (
    <Link href={href} className={`${cls} hover:ring-2 hover:ring-stone-300`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function FilterPill({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 text-xs font-medium ${
        active ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
      }`}
    >
      {label}
    </Link>
  );
}
