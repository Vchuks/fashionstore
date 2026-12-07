"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { categories } from "@/config/store";
import {
  deleteProductAction,
  saveProductAction,
  type ProductDraft,
  type ProductFormState,
} from "@/app/admin/product-actions";

type Props = {
  initial: ProductDraft;
  originalSlug?: string; // set when editing
};

const SIZE_PRESETS = [
  { label: "S – XL", value: "S, M, L, XL" },
  { label: "XS – XXL", value: "XS, S, M, L, XL, XXL" },
  { label: "One size", value: "One size" },
  { label: "No sizes", value: "" },
];

const input = "w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-stone-900 focus:outline-none";
const label = "mb-1 block text-sm font-semibold";

export function ProductForm({ initial, originalSlug }: Props) {
  const [state, formAction] = useActionState<ProductFormState, FormData>(saveProductAction, { attempt: 0 });
  const values = state.draft ?? initial;

  return (
    <div className="space-y-6">
      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {state.error}
          {state.attempt > 0 && " (If you had chosen new photos, please choose them again.)"}
        </p>
      )}
      {/* key: after a failed save, remount so the fields show what was typed */}
      <FormFields key={state.attempt} values={values} originalSlug={originalSlug} action={formAction} />
      {originalSlug && <DeleteProduct slug={originalSlug} name={initial.name} />}
    </div>
  );
}

function FormFields({
  values,
  originalSlug,
  action,
}: {
  values: ProductDraft;
  originalSlug?: string;
  action: (fd: FormData) => void;
}) {
  const sizesRef = useRef<HTMLInputElement>(null);
  const [mainImage, setMainImage] = useState(values.image ?? "");
  const [mainPreview, setMainPreview] = useState<string>();
  const nextKey = useRef(values.colors.length);
  const [colors, setColors] = useState(() =>
    values.colors.map((c, i) => ({ ...c, key: i, preview: undefined as string | undefined })),
  );

  const updateColor = (key: number, change: Partial<(typeof colors)[number]>) =>
    setColors((rows) => rows.map((r) => (r.key === key ? { ...r, ...change } : r)));

  const previewOf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    return file ? URL.createObjectURL(file) : undefined;
  };

  return (
    <form action={action} className="space-y-6">
      {originalSlug && <input type="hidden" name="originalSlug" value={originalSlug} />}

      <section className="space-y-4 rounded-2xl bg-white p-5 sm:p-6">
        <h2 className="font-semibold">Details</h2>
        <div>
          <label htmlFor="name" className={label}>Product name</label>
          <input id="name" name="name" required maxLength={80} defaultValue={values.name} placeholder="e.g. Ankara Maxi Dress" className={input} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className={label}>Category</label>
            <select id="category" name="category" required defaultValue={values.category} className={input}>
              <option value="" disabled>Choose…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="badge" className={label}>
              Badge <span className="font-normal text-stone-500">(optional)</span>
            </label>
            <input id="badge" name="badge" maxLength={20} defaultValue={values.badge} placeholder="e.g. New, Bestseller" className={input} />
          </div>
        </div>
        <div>
          <label htmlFor="description" className={label}>Description</label>
          <textarea id="description" name="description" rows={4} defaultValue={values.description} placeholder="Fabric, fit, care, what it's good for…" className={input} />
        </div>
      </section>

      <section className="space-y-4 rounded-2xl bg-white p-5 sm:p-6">
        <h2 className="font-semibold">Price and stock</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="price" className={label}>Price (₦)</label>
            <input id="price" name="price" type="number" inputMode="numeric" min={1} step={1} required defaultValue={values.price} placeholder="25000" className={input} />
          </div>
          <div>
            <label htmlFor="compareAtPrice" className={label}>
              Was (₦) <span className="font-normal text-stone-500">(for sales)</span>
            </label>
            <input id="compareAtPrice" name="compareAtPrice" type="number" inputMode="numeric" min={1} step={1} defaultValue={values.compareAtPrice} placeholder="Optional" className={input} />
          </div>
          <div>
            <label htmlFor="stock" className={label}>In stock</label>
            <input id="stock" name="stock" type="number" inputMode="numeric" min={0} step={1} required defaultValue={values.stock} placeholder="10" className={input} />
          </div>
        </div>
        <div>
          <label htmlFor="sizes" className={label}>
            Sizes <span className="font-normal text-stone-500">(separate with commas)</span>
          </label>
          <input id="sizes" name="sizes" ref={sizesRef} defaultValue={values.sizes} placeholder="e.g. S, M, L, XL" className={input} />
          <div className="mt-2 flex flex-wrap gap-2">
            {SIZE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => sizesRef.current && (sizesRef.current.value = p.value)}
                className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium hover:bg-stone-200"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl bg-white p-5 sm:p-6">
        <div>
          <h2 className="font-semibold">Photos and colours</h2>
          <p className="text-sm text-stone-600">
            Add a colour for each fabric or shade, each with its own photo. Shoppers pick a colour and the photo changes.
            For a single-colour item, just add a main photo.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <PhotoBox src={mainPreview ?? mainImage} />
          <div className="space-y-2 text-sm">
            <p className="font-semibold">Main photo {colors.length > 0 && <span className="font-normal text-stone-500">(optional when colours have photos)</span>}</p>
            <input type="hidden" name="imageExisting" value={mainImage} />
            <input
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setMainPreview(previewOf(e))}
              className="block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-stone-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
            {mainImage && !mainPreview && (
              <button type="button" onClick={() => setMainImage("")} className="text-xs font-medium text-red-700 underline">
                Remove photo
              </button>
            )}
          </div>
        </div>

        <ul className="space-y-3">
          {colors.map((c) => (
            <li key={c.key} className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 p-3">
              <PhotoBox src={c.preview ?? c.image} filter={c.preview ? undefined : c.imageFilter} small />
              <input type="hidden" name="colorId" value={c.id} />
              <input type="hidden" name="colorExisting" value={c.image ?? ""} />
              <input type="hidden" name="colorFilter" value={c.preview ? "" : (c.imageFilter ?? "")} />
              <input
                type="color"
                name="colorSwatch"
                value={c.swatch}
                onChange={(e) => updateColor(c.key, { swatch: e.target.value })}
                aria-label="Colour"
                className="h-10 w-10 cursor-pointer rounded-full border border-stone-300"
              />
              <input
                name="colorName"
                value={c.name}
                onChange={(e) => updateColor(c.key, { name: e.target.value })}
                placeholder="Colour name, e.g. Navy"
                aria-label="Colour name"
                maxLength={30}
                className={`${input} min-w-0 flex-1 basis-40`}
              />
              <input
                name="colorImage"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label={`Photo for ${c.name || "this colour"}`}
                onChange={(e) => updateColor(c.key, { preview: previewOf(e) })}
                className="w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-stone-200 file:px-3 file:py-1.5 file:text-xs file:font-semibold sm:w-auto"
              />
              <button
                type="button"
                onClick={() => setColors((rows) => rows.filter((r) => r.key !== c.key))}
                className="text-xs font-medium text-red-700 underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() =>
            setColors((rows) => [...rows, { key: nextKey.current++, id: "", name: "", swatch: "#57534e", image: undefined, imageFilter: undefined, preview: undefined }])
          }
          className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold hover:border-stone-900"
        >
          + Add colour
        </button>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 sm:p-6">
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="hidden" defaultChecked={values.hidden} className="h-5 w-5" />
          <span>
            <span className="font-semibold">Hide from shop</span>
            <span className="block text-stone-500">Keep it here but don&apos;t show it to customers.</span>
          </span>
        </label>
        <div className="flex gap-3">
          <Link href="/admin/products" className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold hover:border-stone-900">
            Cancel
          </Link>
          <SaveButton />
        </div>
      </section>
    </form>
  );
}

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-full bg-stone-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-stone-700 disabled:opacity-60">
      {pending ? "Saving…" : "Save product"}
    </button>
  );
}

function PhotoBox({ src, small, filter }: { src?: string; small?: boolean; filter?: string }) {
  return (
    <div className={`${small ? "h-16 w-12" : "h-28 w-22"} shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-stone-200`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-contain" style={filter ? { filter } : undefined} />
      ) : (
        <div className="flex h-full items-center justify-center text-[10px] text-stone-400">No photo</div>
      )}
    </div>
  );
}

function DeleteProduct({ slug, name }: { slug: string; name: string }) {
  return (
    <form
      action={deleteProductAction}
      onSubmit={(e) => {
        if (!confirm(`Delete "${name}"? This can't be undone. Past orders keep their details.`)) e.preventDefault();
      }}
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:p-6"
    >
      <input type="hidden" name="slug" value={slug} />
      <p className="text-sm text-red-900">
        <span className="font-semibold">Delete this product.</span> To take it off the shop for now, use &quot;Hide from shop&quot; instead.
      </p>
      <button type="submit" className="rounded-full bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800">
        Delete
      </button>
    </form>
  );
}
