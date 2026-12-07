"use client";

import { useEffect, useRef, useState } from "react";
import { getColor, type Product } from "@/data/products";
import { useCart } from "@/store/cart";
import { ColorSwatches } from "./ColorSwatches";

// Cart button on product cards. If the product has several colours or sizes,
// a small panel opens over the image to choose them first.
export function QuickAdd({ product }: { product: Product }) {
  const add = useCart((s) => s.add);
  const needsColor = (product.colors?.length ?? 0) > 1;
  const needsSize = (product.sizes?.length ?? 0) > 1;
  const [picking, setPicking] = useState(false);
  const [colorId, setColorId] = useState(product.colors?.[0]?.id);
  const [size, setSize] = useState<string | undefined>(needsSize ? undefined : product.sizes?.[0]);
  const [added, setAdded] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const soldOut = product.stock <= 0;

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1600);
    return () => clearTimeout(t);
  }, [added]);

  useEffect(() => {
    if (!picking) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !panelRef.current?.contains(e.target as Node)) {
        setPicking(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [picking]);

  function addToCart() {
    const color = getColor(product, colorId);
    add({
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
    });
    setPicking(false);
    setAdded(true);
    if (needsSize) setSize(undefined);
  }

  const color = getColor(product, colorId);

  return (
    <div ref={panelRef}>
      {picking && (
        <div className="absolute inset-x-2 bottom-2 z-10 space-y-2 rounded-2xl bg-white/95 p-3 shadow-lg backdrop-blur sm:inset-x-3 sm:bottom-3">
          {needsColor && (
            <div>
              <p className="text-xs font-semibold text-stone-700">
                Colour: <span className="font-normal">{color?.name}</span>
              </p>
              <div className="mt-1.5">
                <ColorSwatches colors={product.colors!} value={colorId} onChange={setColorId} size="sm" />
              </div>
            </div>
          )}
          {needsSize && (
            <div>
              <p className="text-xs font-semibold text-stone-700">Size</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {product.sizes!.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    aria-pressed={size === s}
                    className={`min-w-9 rounded-lg border px-2 py-1 text-xs font-semibold ${
                      size === s ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 hover:border-stone-900"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={addToCart}
            disabled={needsSize && !size}
            className="w-full rounded-full bg-stone-900 px-3 py-2 text-xs font-semibold text-white hover:bg-stone-700 disabled:bg-stone-300 disabled:text-stone-600"
          >
            {needsSize && !size ? "Choose a size" : "Add to cart"}
          </button>
        </div>
      )}
      <button
        type="button"
        disabled={soldOut}
        onClick={() => (needsColor || needsSize ? setPicking((p) => !p) : addToCart())}
        aria-label={soldOut ? `${product.name} is sold out` : `Add ${product.name} to cart`}
        aria-expanded={needsColor || needsSize ? picking : undefined}
        title={soldOut ? "Sold out" : "Add to cart"}
        className={`absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full shadow-md transition sm:right-3 sm:top-3 sm:h-11 sm:w-11 ${
          added ? "bg-green-600 text-white" : "bg-white text-stone-900 hover:bg-stone-900 hover:text-white"
        } disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {added ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M6 7h12l-1 13H7L6 7z" strokeLinejoin="round" />
            <path d="M9 7V6a3 3 0 016 0v1" strokeLinecap="round" />
            <path d="M12 11v5M9.5 13.5h5" strokeLinecap="round" />
          </svg>
        )}
      </button>
      <span className="sr-only" aria-live="polite">{added ? `${product.name} added to cart` : ""}</span>
    </div>
  );
}
