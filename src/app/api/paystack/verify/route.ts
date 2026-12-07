// Confirms a payment with Paystack's server, then marks the saved order as paid.
// Requires PAYSTACK_SECRET_KEY in .env.local (never expose it to the browser).

import { getOrder, updateOrder } from "@/lib/server/orders-db";

export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get("reference");
  const secret = process.env.PAYSTACK_SECRET_KEY;

  if (!reference) return Response.json({ verified: false, reason: "missing-reference" }, { status: 400 });
  const order = await getOrder(reference);
  if (!order) return Response.json({ verified: false, reason: "unknown-order" }, { status: 404 });
  if (order.paymentVerified) return Response.json({ verified: true, order });
  if (!secret) return Response.json({ verified: false, reason: "no-secret-key", order });

  try {
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
      cache: "no-store",
    });
    const body = (await res.json()) as { status: boolean; data?: { status: string; amount: number; currency: string } };
    const paid =
      body.status &&
      body.data?.status === "success" &&
      body.data.currency === "NGN" &&
      body.data.amount === order.total * 100; // Paystack amounts are in kobo

    if (!paid) return Response.json({ verified: false, reason: "not-paid", order });

    const updated = await updateOrder(reference, (o) => ({
      ...o,
      paymentVerified: true,
      status: o.status === "pending_payment" ? "paid" : o.status,
      history:
        o.status === "pending_payment"
          ? [...o.history, { status: "paid", at: new Date().toISOString(), note: "Verified with Paystack" }]
          : o.history,
    }));
    return Response.json({ verified: true, order: updated });
  } catch {
    return Response.json({ verified: false, reason: "paystack-unreachable", order }, { status: 502 });
  }
}
