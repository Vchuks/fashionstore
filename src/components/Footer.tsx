import Link from "next/link";
import { store } from "@/config/store";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-stone-200 bg-stone-50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
        <div>
          <p className="font-serif text-xl font-semibold text-stone-900">{store.name}</p>
          <p className="mt-2 text-sm text-stone-600">{store.tagline}</p>
        </div>
        <div className="text-sm text-stone-600">
          <p className="font-semibold text-stone-900">Contact</p>
          <p className="mt-2">{store.address}</p>
          <p>
            <a href={`mailto:${store.email}`} className="hover:underline">
              {store.email}
            </a>
          </p>
          <p>
            <a href={`https://wa.me/${store.whatsappNumber}`} className="hover:underline" target="_blank" rel="noopener">
              Chat on WhatsApp
            </a>
          </p>
        </div>
        <div className="text-sm text-stone-600">
          <p className="font-semibold text-stone-900">Shop</p>
          <p className="mt-2">
            <Link href="/shop" className="hover:underline">
              All products
            </Link>
          </p>
          <p>
            <Link href="/cart" className="hover:underline">
              Your cart
            </Link>
          </p>
          <p>Secure payments by Paystack</p>
        </div>
      </div>
      <p className="pb-8 text-center text-xs text-stone-400">
        © {store.copyrightYear} {store.name}. All rights reserved.
      </p>
    </footer>
  );
}
