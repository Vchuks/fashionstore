"use client";

import { useState } from "react";
import Link from "next/link";
import { getColor, type Product } from "@/data/products";
import { useCart } from "@/store/cart";
import { ColorSwatches } from "@/components/ColorSwatches";

type Props = {
  product: Product;
  colorId?: string;
  onColorChange: (id: string) => void;
};

export function AddToCart({ product, colorId, onColorChange }: Props) {
  const add = useCart((s) => s.add);
  const color = getColor(product, colorId);
  const needsSize = !!product.sizes && product.sizes.length > 1;
  const [size, setSize] = useState<string | undefined>(product.sizes?.length === 1 ? product.sizes[0] : undefined);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  function handleAdd() {
    if (needsSize && !size) {
      setError("Please choose a size.");
      return;
    }
    add(
      {
        slug: product.slug,
        name: product.name,
        price: product.price,
        size,
        color: color?.id,
        colorName: color?.name,
        palette: product.palette,
        image: color?.image ?? product.image,
        imageFilter: color?.imageFilter,
        stock: product.stock,
      },
      quantity,
    );
    setError("");
    setAdded(true);
  }

  return (
    <div className="mt-8 space-y-6">
      {product.colors && product.colors.length > 0 && (
        <fieldset>
          <legend className="text-sm font-semibold">
            Colour: <span className="font-normal text-stone-600">{color?.name}</span>
          </legend>
          <div className="mt-2">
            <ColorSwatches
              colors={product.colors}
              value={colorId}
              onChange={(id) => {
                onColorChange(id);
                setAdded(false);
              }}
            />
          </div>
        </fieldset>
      )}

      {product.sizes && (
        <fieldset>
          <legend className="text-sm font-semibold">Size</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSize(s);
                  setError("");
                  setAdded(false);
                }}
                aria-pressed={size === s}
                className={`min-w-12 rounded-xl border px-4 py-2 text-sm font-medium ${
                  size === s ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 hover:border-stone-900"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-full border border-stone-300">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-4 py-3 text-lg"
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-8 text-center font-semibold" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
            className="px-4 py-3 text-lg"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="flex-1 rounded-full bg-stone-900 px-6 py-3 font-semibold text-white hover:bg-stone-700"
        >
          Add to cart
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {error}
        </p>
      )}
      {added && (
        <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">
          Added to your cart.{" "}
          <Link href="/cart" className="font-semibold underline underline-offset-4">
            View cart
          </Link>
        </p>
      )}
      <p className="text-sm text-stone-500">{product.stock} in stock</p>
    </div>
  );
}
