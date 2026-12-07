// ─────────────────────────────────────────────────────────────
// Rebrand the whole store for a new client by editing this file
// (and src/data/products.ts). Nothing else needs to change.
// ─────────────────────────────────────────────────────────────

export type DeliveryZone = {
  id: string;
  name: string;
  fee: number; // in naira
  eta: string;
};

export const store = {
  name: "Ọjà Lane",
  tagline: "Modern African fashion, delivered across Lagos and Nigeria.",
  description:
    "Hand-picked Ankara, Adire and everyday pieces from Nigerian makers. Order online, pay securely with card or transfer, and get it delivered to your door.",

  // Shown as a strip at the top of every page. Set to "" to hide.
  demoNotice: "Demo store: payments run in test mode and no real orders are placed.",

  // International format, digits only (used for wa.me links). Replace with the client's number.
  whatsappNumber: "2340000000000",
  email: "hello@example.com",
  instagram: "https://instagram.com/",
  address: "Lekki Phase 1, Lagos",

  currency: "NGN",
  copyrightYear: 2026,

  // Where the products come from:
  // "fakestore" loads them live from the free Fake Store API (https://fakestoreapi.com), good
  //   for a demo when you don't have a client's products yet. Read-only in the admin.
  // "local" uses the products the owner manages in /admin/products (starting from
  //   src/data/products.ts). Use this for a real client.
  productSource: "fakestore" as "fakestore" | "local",

  // Orders at or above this amount get free delivery. Set to 0 to turn off.
  freeDeliveryThreshold: 150000,

  deliveryZones: [
    { id: "island", name: "Lagos Island (Lekki, VI, Ikoyi, Ajah)", fee: 3500, eta: "Same day or next day" },
    { id: "mainland", name: "Lagos Mainland (Ikeja, Yaba, Surulere, Gbagada)", fee: 4500, eta: "1–2 days" },
    { id: "outskirts", name: "Lagos Outskirts (Ikorodu, Badagry, Epe)", fee: 6000, eta: "2–3 days" },
    { id: "southwest", name: "Ogun, Oyo, Osun, Ondo, Ekiti", fee: 7500, eta: "2–4 days" },
    { id: "nationwide", name: "Other states (via courier)", fee: 10000, eta: "3–5 days" },
    { id: "pickup", name: "Pick up from our store (Lekki)", fee: 0, eta: "Ready in 24 hours" },
  ] satisfies DeliveryZone[],
} as const;

export const categories = [
  { id: "women", name: "Women" },
  { id: "men", name: "Men" },
  { id: "accessories", name: "Accessories" },
] as const;

export type CategoryId = (typeof categories)[number]["id"];
