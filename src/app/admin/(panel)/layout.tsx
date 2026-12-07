import Link from "next/link";
import type { Metadata } from "next";
import { store } from "@/config/store";
import { logoutAction } from "../actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-stone-100">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-4 sm:gap-6">
            <Link href="/admin" className="font-serif text-xl font-semibold">
              <span className="hidden sm:inline">{store.name} </span><span className="font-sans text-sm font-medium text-stone-500">Admin</span>
            </Link>
            <nav className="flex gap-4 text-sm font-medium text-stone-600">
              <Link href="/admin" className="hover:text-stone-900">
                Orders
              </Link>
              <Link href="/admin/products" className="hover:text-stone-900">
                Products
              </Link>
              <Link href="/" className="hidden hover:text-stone-900 sm:inline" target="_blank">
                View store ↗
              </Link>
            </nav>
          </div>
          <form action={logoutAction}>
            <button type="submit" className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium hover:border-stone-900">
              Log out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
