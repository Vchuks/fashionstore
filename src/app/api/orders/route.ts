// Creates an order. Prices, delivery fee and total are recalculated here from the
// product list, so a customer can't change them in the browser.

import { getColor } from "@/data/products";
import { readProducts } from "@/lib/server/products-db";
import { store } from "@/config/store";
import { insertOrder } from "@/lib/server/orders-db";
import type { NewOrderRequest, Order } from "@/lib/order";

function newReference() {
  const rand = crypto.randomUUID().slice(0, 6).toUpperCase();
  return `ORD-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

function bad(message: string) {
  return Response.json({ error: message }, { status: 400 });
}

export async function POST(request: Request) {
  let body: NewOrderRequest;
  try {
    body = (await request.json()) as NewOrderRequest;
  } catch {
    return bad("Invalid request.");
  }

  const zone = store.deliveryZones.find((z) => z.id === body.zoneId);
  if (!zone) return bad("Choose a valid delivery area.");
  if (!Array.isArray(body.items) || body.items.length === 0) return bad("Your cart is empty.");
  if (!["paystack", "demo", "whatsapp"].includes(body.paymentMethod)) return bad("Invalid payment method.");

  const c = body.customer ?? ({} as NewOrderRequest["customer"]);
  if (!c.name?.trim() || !/^\S+@\S+\.\S+$/.test(c.email ?? "") || !c.phone?.trim()) {
    return bad("Please complete your contact details.");
  }

  const products = (await readProducts()).filter((p) => !p.hidden);
  const items: Order["items"] = [];
  for (const line of body.items) {
    const product = products.find((p) => p.slug === line.slug);
    const quantity = Math.floor(Number(line.quantity));
    if (!product) return bad("One of the items is no longer available.");
    if (!(quantity >= 1) || quantity > product.stock) return bad(`Only ${product.stock} of ${product.name} available.`);
    if (product.sizes && product.sizes.length > 1 && !product.sizes.includes(line.size ?? "")) {
      return bad(`Choose a valid size for ${product.name}.`);
    }
    let color: string | undefined;
    if (product.colors?.length) {
      color = getColor(product, line.color)?.name;
      if (!color) return bad(`Choose a colour for ${product.name}.`);
    }
    items.push({ slug: product.slug, name: product.name, price: product.price, size: line.size, color, quantity });
  }

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const free = store.freeDeliveryThreshold > 0 && subtotal >= store.freeDeliveryThreshold;
  const delivery = free ? 0 : zone.fee;

  // Demo payments are only allowed while no real Paystack key is configured.
  const demoAllowed = !process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
  if (body.paymentMethod === "demo" && !demoAllowed) return bad("Demo payments are turned off.");

  const now = new Date().toISOString();
  const paidNow = body.paymentMethod === "demo";
  const order: Order = {
    reference: newReference(),
    customer: {
      name: c.name.trim(),
      email: c.email.trim(),
      phone: c.phone.trim(),
      address: zone.id === "pickup" ? "Store pickup" : (c.address ?? "").trim(),
      notes: c.notes?.trim() || undefined,
    },
    zone: { id: zone.id, name: zone.name, fee: delivery, eta: zone.eta },
    items,
    subtotal,
    delivery,
    total: subtotal + delivery,
    paymentMethod: body.paymentMethod,
    paymentVerified: false,
    status: paidNow ? "paid" : "pending_payment",
    history: paidNow
      ? [
          { status: "pending_payment", at: now },
          { status: "paid", at: now, note: "Demo payment (no money charged)" },
        ]
      : [{ status: "pending_payment", at: now }],
    createdAt: now,
  };

  await insertOrder(order);
  return Response.json({ order }, { status: 201 });
}
