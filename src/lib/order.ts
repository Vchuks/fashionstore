// Shared order types and helpers (used by both the browser and the server).
import { formatNaira } from "./format";

export type PaymentMethod = "paystack" | "demo" | "whatsapp";

export const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "processing",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  processing: "Processing",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export type OrderItem = {
  slug: string;
  name: string;
  price: number;
  size?: string;
  color?: string; // colour name, e.g. "Indigo"
  quantity: number;
};

// "Indigo, size M" style label for an order or cart line ("" when neither is set).
export function variantLabel(i: { size?: string; color?: string }) {
  return [i.color, i.size && `size ${i.size}`].filter(Boolean).join(", ");
}

export type Order = {
  reference: string;
  customer: { name: string; email: string; phone: string; address: string; notes?: string };
  zone: { id: string; name: string; fee: number; eta: string };
  items: OrderItem[];
  subtotal: number;
  delivery: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentVerified: boolean;
  status: OrderStatus;
  history: { status: OrderStatus; at: string; note?: string }[];
  createdAt: string;
};

// What the browser sends when placing an order. Prices are NOT trusted from the browser:
// the server looks them up again from the product list.
export type NewOrderRequest = {
  customer: Order["customer"];
  zoneId: string;
  items: { slug: string; size?: string; color?: string; quantity: number }[]; // color = colour id
  paymentMethod: PaymentMethod;
};

export function orderToWhatsAppText(order: Order, storeName: string) {
  const lines = [
    `Hello ${storeName}, I'd like to place an order (${order.reference}):`,
    "",
    ...order.items.map(
      (i) => `• ${i.quantity} × ${i.name}${variantLabel(i) ? ` (${variantLabel(i)})` : ""}: ${formatNaira(i.price * i.quantity)}`,
    ),
    "",
    `Subtotal: ${formatNaira(order.subtotal)}`,
    `Delivery (${order.zone.name}): ${order.delivery === 0 ? "Free" : formatNaira(order.delivery)}`,
    `Total: ${formatNaira(order.total)}`,
    "",
    `Name: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `Address: ${order.customer.address}`,
  ];
  if (order.customer.notes) lines.push(`Notes: ${order.customer.notes}`);
  return lines.join("\n");
}

// ── Last order, kept in the browser for the confirmation page ──
const KEY = "store-demo-last-order";

export function saveLastOrder(order: Order) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(order));
  } catch {
    /* storage unavailable: the success page will show a generic message */
  }
}

// Returns the raw JSON string so React can compare snapshots cheaply.
export function readLastOrderRaw(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function parseOrder(raw: string | null): Order | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Order;
  } catch {
    return null;
  }
}
