# Online Store Demo (Next.js + Paystack)

A ready-to-rebrand online store for Nigerian businesses: Instagram and WhatsApp vendors,
boutiques, beauty brands, gadget shops and more. Built with Next.js 16, React 19,
TypeScript, Tailwind CSS v4 and Zustand.

The demo brand, **Ọjà Lane**, is fictional. Swap in each client's name, products and
Paystack keys, and it's theirs.

## Features

- Home page with hero, trust strip, featured products and categories
- Shop page with category filters and price sorting, and a quick "add to cart" button on every product
- Product pages with colours (photo changes with the colour), sizes, quantity, stock levels, sale prices and "you may also like"
- Cart saved in the browser (survives refreshes), with a free-delivery progress hint
- Checkout with Nigerian phone validation and **delivery zones with fees** (Lagos Island,
  Mainland, outskirts, other states, store pickup)
- **Paystack payments** (card, bank transfer, USSD), with server-side payment verification
- **Order on WhatsApp** alternative that sends the full order summary to the vendor
- Order confirmation page
- Demo mode: with no Paystack key, payment is simulated, which is safe for showing clients
- Mobile-first, accessible forms (labels, error messages, keyboard friendly)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Rebrand for a new client (about 30 minutes)

1. **`src/config/store.ts`**: store name, tagline, description, WhatsApp number, email,
   address, delivery zones and fees, free-delivery threshold, categories. Set
   `demoNotice` to `""` to hide the demo banner.
2. **Products**: either add them in the admin at `/admin/products`, or edit the starting
   catalogue in `src/data/products.ts` (used until the first save in the admin).
   **Demo products:** while `productSource` in `src/config/store.ts` is `"fakestore"`, the shop
   loads 10 products live from the free Fake Store API (https://fakestoreapi.com): clothing,
   a backpack and a ring, with naira prices and three colour options each (made by recolouring
   the one photo). Nothing is stored locally, and the admin shows them read-only. If the API
   can't be reached, the starting catalogue is shown instead. **For a real client, set
   `productSource: "local"`** so the owner can manage their own products (with a real photo per colour).
3. **Photos**: put product photos in `public/products/` and set `image: "/products/your-photo.jpg"`
   on each product. Products without a photo show a coloured placeholder.
   **Colours:** a product can list `colors`, each with its own photo (by default
   `public/products/<product>-<colour>.svg`). Shoppers pick a colour and the photo changes; the colour
   is saved on the order. The demo pictures are drawn illustrations: replace them with the client's photos.
4. **Paystack**: copy `.env.example` to `.env.local` and add the client's keys from
   the Paystack dashboard. Use **test keys** (`pk_test_…`, `sk_test_…`) until launch.
5. Deploy to **Vercel** (free tier is fine to start) and add the same environment variables there.

## Order admin dashboard (`/admin`)

Open http://localhost:3000/admin. Without `ADMIN_PASSWORD` set, the password is
**`demo-admin`** (the login page says so). **Always set `ADMIN_PASSWORD` and
`ADMIN_SESSION_SECRET` before handing the store to a client.**

- Summary cards: revenue from paid orders, orders today, orders to fulfil, awaiting payment
- Revenue chart for the last 7 days (Lagos time)
- Orders table with status filters and search by name, phone or order reference
- Order page: items, totals, delivery details, payment status and a timeline
- Update status (Paid → Processing → Out for delivery → Delivered, or Cancelled) with an optional note
- "WhatsApp customer" button with a message pre-written for the order's current status
- **Products** (`/admin/products`): the owner adds, edits, hides and deletes products themselves:
  name, category, price and "was" price, stock, sizes, badge, description, and colours with a
  photo for each (JPG, PNG or WebP, up to 4 MB). Changes show in the shop immediately.

Orders are created on the server (`/api/orders`), which recalculates prices from
`src/data/products.ts`, so a customer can't change a price in their browser. Paystack
payments are verified on the server and the order is marked Paid automatically.

**Sample orders:** the dashboard starts with 10 fictional orders so it looks alive in a demo.
Set `SEED_DEMO_ORDERS=false` to start empty. To reset, stop the server and delete `.data/orders.json`.

**Storage limits:** orders, products and uploaded photos are saved in `.data/`
(`orders.json`, `products.json`, `uploads/`). That works on your laptop or a VPS, but on
Vercel the disk is read-only, so changes are kept in memory and lost on restart. For a real
client, use a database (Supabase or MongoDB) in `src/lib/server/orders-db.ts` and
`products-db.ts`, and an image host (Cloudinary or Supabase Storage) in
`src/lib/server/media-store.ts`; nothing else needs to change. To reset the demo, stop the
server and delete the `.data` folder.

## Before going live with a real client

For a paying client, add:

- **A real database** for orders (see "Storage limits" above)
- **Order emails/WhatsApp alerts** to the vendor when a payment succeeds (e.g. Resend, or a Paystack webhook)
- **A Paystack webhook** (`charge.success`) as a backup to the browser-side verification
- Real product photos, a privacy policy and returns policy page

These are good upsell items: charge for the base store, then for the admin dashboard,
a real database, order alerts and monthly maintenance.
