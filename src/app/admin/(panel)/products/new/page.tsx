import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { ProductForm } from "@/components/admin/ProductForm";
import { productsEditable } from "@/lib/server/products-db";
import { ApiSourceNotice } from "@/components/admin/ApiSourceNotice";

export default function NewProductPage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading…</p>}>
      <NewProduct />
    </Suspense>
  );
}

async function NewProduct() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/admin/products" className="text-sm text-stone-600 hover:underline">
        ← All products
      </Link>
      <h1 className="font-serif text-2xl font-semibold sm:text-3xl">Add product</h1>
      {!productsEditable ? (
        <ApiSourceNotice />
      ) : (
      <ProductForm
        initial={{
          name: "",
          category: "",
          price: "",
          compareAtPrice: "",
          stock: "",
          description: "",
          badge: "",
          sizes: "",
          hidden: false,
          colors: [],
        }}
      />
      )}
    </div>
  );
}
