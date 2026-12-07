import type { CategoryId } from "@/config/store";

export type Product = {
  slug: string;
  name: string;
  price: number; // naira
  compareAtPrice?: number; // original price, shown struck through when on sale
  category: CategoryId;
  description: string;
  sizes?: string[];
  badge?: string;
  stock: number;
  // Put real photos in /public/products and set e.g. "/products/adire-dress.jpg".
  // Leave empty to show a coloured placeholder.
  image?: string;
  // Colour options. Each colour has its own photo; the first colour is the default.
  // Leave out for products that come in one colour.
  colors?: ProductColor[];
  // Placeholder colours (used when there is no image)
  palette: [string, string];
  // Hidden products stay in the admin but don't show in the shop.
  hidden?: boolean;
};

export type ProductColor = {
  id: string;
  name: string;
  swatch: string;
  image?: string;
  // Optional CSS filter that recolours the photo, e.g. "hue-rotate(120deg)". Used by the demo
  // importer to make colour options from one photo; real stores upload a photo per colour.
  imageFilter?: string;
};

// Only allow simple CSS filter functions (no url(), no quotes).
export const isSafeImageFilter = (f: string) => f.length <= 200 && /^[a-z0-9().,%\s-]*$/i.test(f) && !/url/i.test(f);

// Photos for colours live at /public/products/<product-slug>-<colour-id>.svg (or .jpg: change it here).
const color = (slug: string, id: string, name: string, swatch: string): ProductColor => ({
  id,
  name,
  swatch,
  image: `/products/${slug}-${id}.svg`,
});

const productList: Product[] = [
  {
    slug: "adire-wrap-dress",
    colors: [
      color("adire-wrap-dress", "indigo", "Indigo", "#1e3a8a"),
      color("adire-wrap-dress", "black", "Black", "#1c1917"),
      color("adire-wrap-dress", "rust", "Rust", "#9a3412"),
    ],
    name: "Adire Wrap Dress",
    price: 38500,
    compareAtPrice: 45000,
    category: "women",
    description:
      "A flowing midi wrap dress in hand-dyed indigo Adire. Adjustable waist tie, flutter sleeves and a soft cotton feel for Lagos heat.",
    sizes: ["S", "M", "L", "XL"],
    badge: "Bestseller",
    stock: 12,
    palette: ["#1e3a8a", "#60a5fa"],
  },
  {
    slug: "ankara-two-piece-set",
    colors: [
      color("ankara-two-piece-set", "orange", "Orange", "#c2410c"),
      color("ankara-two-piece-set", "green", "Green", "#166534"),
      color("ankara-two-piece-set", "blue", "Blue", "#1d4ed8"),
    ],
    name: "Ankara Two-Piece Set",
    price: 42000,
    category: "women",
    description:
      "Cropped peplum top with matching high-waist trousers in a bold Ankara print. Fully lined, with a concealed side zip.",
    sizes: ["S", "M", "L"],
    badge: "New",
    stock: 8,
    palette: ["#c2410c", "#facc15"],
  },
  {
    slug: "kaftan-maxi",
    colors: [
      color("kaftan-maxi", "emerald", "Emerald", "#065f46"),
      color("kaftan-maxi", "wine", "Wine", "#7f1d1d"),
      color("kaftan-maxi", "cream", "Cream", "#e9dcc0"),
    ],
    name: "Embroidered Kaftan Maxi",
    price: 29900,
    category: "women",
    description:
      "Relaxed-fit maxi kaftan with gold neckline embroidery. Easy to dress up for owambe or down for brunch.",
    sizes: ["One size"],
    stock: 20,
    palette: ["#065f46", "#6ee7b7"],
  },
  {
    slug: "senator-native-set",
    colors: [
      color("senator-native-set", "black", "Black", "#1f2937"),
      color("senator-native-set", "navy", "Navy", "#1e3a5f"),
      color("senator-native-set", "wine", "Wine", "#5b1a2b"),
      color("senator-native-set", "cream", "Cream", "#e7dcc6"),
    ],
    name: "Classic Senator Set",
    price: 55000,
    category: "men",
    description:
      "Tailored senator top and trousers in premium cashmere-blend fabric, with contrast piping. Made to measure in 5 working days.",
    sizes: ["M", "L", "XL", "XXL"],
    badge: "Bestseller",
    stock: 6,
    palette: ["#111827", "#6b7280"],
  },
  {
    slug: "ankara-print-shirt",
    colors: [
      color("ankara-print-shirt", "rust", "Rust", "#7c2d12"),
      color("ankara-print-shirt", "blue", "Blue", "#1e3a8a"),
    ],
    name: "Ankara Print Shirt",
    price: 18500,
    category: "men",
    description:
      "Short-sleeve cotton shirt in a modern geometric Ankara print. Pairs with jeans or chinos.",
    sizes: ["S", "M", "L", "XL"],
    stock: 25,
    palette: ["#7c2d12", "#f97316"],
  },
  {
    slug: "agbada-three-piece",
    colors: [
      color("agbada-three-piece", "purple", "Purple", "#4c1d95"),
      color("agbada-three-piece", "white", "White", "#f5f5f4"),
      color("agbada-three-piece", "sky", "Sky blue", "#0c4a6e"),
    ],
    name: "Agbada Three-Piece",
    price: 95000,
    compareAtPrice: 110000,
    category: "men",
    description:
      "Statement agbada with inner kaftan and trousers, finished with hand embroidery. Ideal for weddings and big celebrations.",
    sizes: ["L", "XL", "XXL"],
    badge: "Limited",
    stock: 3,
    palette: ["#4c1d95", "#c4b5fd"],
  },
  {
    slug: "gele-headwrap",
    colors: [
      color("gele-headwrap", "fuchsia", "Fuchsia", "#be185d"),
      color("gele-headwrap", "gold", "Gold", "#b45309"),
      color("gele-headwrap", "emerald", "Emerald", "#047857"),
    ],
    name: "Pre-tied Gele",
    price: 12000,
    category: "accessories",
    description:
      "Ready-to-wear auto gele in shimmering aso-oke. Adjustable fit, no stylist needed.",
    stock: 30,
    palette: ["#be185d", "#f9a8d4"],
  },
  {
    slug: "beaded-necklace",
    image: "/products/beaded-necklace.svg",
    name: "Coral Bead Necklace",
    price: 15500,
    category: "accessories",
    description:
      "Layered coral-style bead necklace with a gold-tone clasp. Finishes any traditional outfit.",
    stock: 15,
    palette: ["#b91c1c", "#fca5a5"],
  },
  {
    slug: "ankara-tote-bag",
    colors: [
      color("ankara-tote-bag", "mustard", "Mustard", "#a16207"),
      color("ankara-tote-bag", "blue", "Blue", "#1e40af"),
    ],
    name: "Ankara Tote Bag",
    price: 9500,
    category: "accessories",
    description:
      "Roomy everyday tote in durable Ankara canvas with leather handles and an inside zip pocket.",
    badge: "New",
    stock: 40,
    palette: ["#a16207", "#fde047"],
  },
];

// The starting catalogue. The live catalogue is edited in the admin (/admin/products)
// and stored by src/lib/server/products-db.ts; this list is only used until the first save.
export const seedProducts: Product[] = productList;

// Products with colours show their first colour's photo when no main photo is set.
export function withDefaultImage(p: Product): Product {
  return { ...p, image: p.image || p.colors?.[0]?.image };
}

export function getColor(product: Product, colorId?: string) {
  return product.colors?.find((c) => c.id === colorId);
}
