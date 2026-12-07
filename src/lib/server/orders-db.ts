// Server-only order storage.
//
// DEMO STORAGE: orders are kept in .data/orders.json. That's perfect for running the demo
// on your laptop. On hosts with a read-only disk (e.g. Vercel) it falls back to memory, so
// orders reset when the server restarts. For a real client, replace the four functions
// below (listOrders, getOrder, insertOrder, updateOrder) with a database such as
// MongoDB or Supabase. Nothing else in the app needs to change.

import { promises as fs } from "node:fs";
import path from "node:path";
import { seedProducts as products } from "@/data/products";
import { store } from "@/config/store";
import type { Order, OrderStatus } from "@/lib/order";

const FILE = path.join(process.cwd(), ".data", "orders.json");

let memory: Order[] | null = null;
let useMemoryOnly = false;
let queue: Promise<unknown> = Promise.resolve();

// Serialise writes so two orders arriving at once can't overwrite each other.
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

// Always re-read the file: API routes and pages can run in separate module instances,
// so an in-memory copy could go stale. Memory is only used when the disk is read-only.
async function load(): Promise<Order[]> {
  if (useMemoryOnly && memory) return memory;
  if (!useMemoryOnly) {
    try {
      return JSON.parse(await fs.readFile(FILE, "utf8")) as Order[];
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") useMemoryOnly = true;
    }
  }
  const seeded = process.env.SEED_DEMO_ORDERS === "false" ? [] : sampleOrders();
  await save(seeded);
  return seeded;
}

async function save(orders: Order[]) {
  memory = orders;
  if (useMemoryOnly) return;
  try {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(orders, null, 2), "utf8");
  } catch {
    useMemoryOnly = true; // read-only host: keep going in memory
  }
}

export async function listOrders(): Promise<Order[]> {
  const orders = await load();
  return [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getOrder(reference: string): Promise<Order | undefined> {
  return (await load()).find((o) => o.reference === reference);
}

export function insertOrder(order: Order) {
  return withLock(async () => {
    const orders = await load();
    await save([...orders, order]);
    return order;
  });
}

export function updateOrder(reference: string, change: (o: Order) => Order) {
  return withLock(async () => {
    const orders = await load();
    let updated: Order | undefined;
    const next = orders.map((o) => (o.reference === reference ? (updated = change(o)) : o));
    if (updated) await save(next);
    return updated;
  });
}

export function setStatus(reference: string, status: OrderStatus, note?: string) {
  return updateOrder(reference, (o) => ({
    ...o,
    status,
    history: [...o.history, { status, at: new Date().toISOString(), note }],
  }));
}

// ── Sample orders so the dashboard has something to show in a demo ──
function sampleOrders(): Order[] {
  const people = [
    ["Adaeze Okafor", "Lekki Phase 1", "island"],
    ["Tunde Bakare", "Ikeja GRA", "mainland"],
    ["Chioma Eze", "Yaba", "mainland"],
    ["Ibrahim Musa", "Victoria Island", "island"],
    ["Funke Adeyemi", "Ikorodu", "outskirts"],
    ["Emeka Nwosu", "Abeokuta, Ogun", "southwest"],
    ["Halima Bello", "Abuja", "nationwide"],
    ["Seyi Ogunleye", "Ajah", "island"],
    ["Ngozi Obi", "Surulere", "mainland"],
    ["Kelechi Uche", "Lekki", "pickup"],
  ] as const;
  const plan: { day: number; picks: [number, string | undefined, number][]; status: OrderStatus; method: Order["paymentMethod"] }[] = [
    { day: 0, picks: [[0, "M", 1], [6, undefined, 1]], status: "paid", method: "paystack" },
    { day: 0, picks: [[3, "L", 1]], status: "pending_payment", method: "whatsapp" },
    { day: 1, picks: [[1, "S", 1], [8, undefined, 2]], status: "processing", method: "paystack" },
    { day: 1, picks: [[5, "XL", 1]], status: "out_for_delivery", method: "paystack" },
    { day: 2, picks: [[4, "M", 2]], status: "delivered", method: "paystack" },
    { day: 3, picks: [[2, "One size", 1], [7, undefined, 1]], status: "delivered", method: "whatsapp" },
    { day: 4, picks: [[0, "L", 1]], status: "cancelled", method: "paystack" },
    { day: 5, picks: [[3, "M", 1], [4, "L", 1]], status: "delivered", method: "paystack" },
    { day: 6, picks: [[6, undefined, 3]], status: "delivered", method: "paystack" },
    { day: 6, picks: [[1, "M", 1]], status: "delivered", method: "paystack" },
  ];
  const now = Date.now();
  return plan.map((p, i) => {
    const [name, area, zoneId] = people[i];
    const zone = store.deliveryZones.find((z) => z.id === zoneId)!;
    const items = p.picks.map(([idx, size, quantity]) => {
      const pr = products[idx];
      return { slug: pr.slug, name: pr.name, price: pr.price, size, color: pr.colors?.[0]?.name, quantity };
    });
    const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
    const delivery = subtotal >= store.freeDeliveryThreshold ? 0 : zone.fee;
    const createdAt = new Date(now - p.day * 86_400_000 - (i + 1) * 3_600_000).toISOString();
    const flow: OrderStatus[] =
      p.status === "cancelled"
        ? ["pending_payment", "cancelled"]
        : (["pending_payment", "paid", "processing", "out_for_delivery", "delivered"] as OrderStatus[]).slice(
            0,
            ["pending_payment", "paid", "processing", "out_for_delivery", "delivered"].indexOf(p.status) + 1,
          );
    return {
      reference: `ORD-SAMPLE-${String(i + 1).padStart(3, "0")}`,
      customer: {
        name,
        email: `${name.split(" ")[0].toLowerCase()}@example.com`,
        phone: `0803000${String(1000 + i)}`,
        address: zoneId === "pickup" ? "Store pickup" : `${10 + i} Sample Street, ${area}`,
      },
      zone: { id: zone.id, name: zone.name, fee: delivery, eta: zone.eta },
      items,
      subtotal,
      delivery,
      total: subtotal + delivery,
      paymentMethod: p.method,
      paymentVerified: p.method === "paystack" && p.status !== "cancelled" && p.status !== "pending_payment",
      status: p.status,
      history: flow.map((s, k) => ({ status: s, at: new Date(Date.parse(createdAt) + k * 5_400_000).toISOString() })),
      createdAt,
    };
  });
}
