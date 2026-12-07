import type { Metadata } from "next";
import { store } from "@/config/store";
import { usingDemoPassword, DEMO_PASSWORD } from "@/lib/server/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin login", robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-stone-100 px-4 py-16">
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-sm">
        <p className="font-serif text-2xl font-semibold">{store.name}</p>
        <h1 className="mt-1 text-stone-600">Store admin</h1>
        <LoginForm />
        {usingDemoPassword && (
          <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900">
            Demo mode: the password is <span className="font-mono font-semibold">{DEMO_PASSWORD}</span>. Set
            ADMIN_PASSWORD in .env.local before handing this to a client.
          </p>
        )}
      </div>
    </main>
  );
}
