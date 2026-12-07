"use client";

import { useState, type ReactNode } from "react";
import { getColor, type Product } from "@/data/products";
import { ProductImage } from "@/components/ProductImage";
import { AddToCart } from "./AddToCart";

// Image + buying options. Holds the chosen colour so the photo changes with it.
// `info` (title, price, description) and `extra` (delivery notes) are rendered by the server page.
export function ProductDetail({ product, info, extra }: { product: Product; info: ReactNode; extra: ReactNode }) {
  const [colorId, setColorId] = useState(product.colors?.[0]?.id);
  const color = getColor(product, colorId);
  const image = color?.image ?? product.image;

  return (
    <div className="mt-4 grid gap-6 sm:mt-6 md:grid-cols-2 md:gap-10">
      {/* On phones the image is capped so the title and price stay close to the top */}
      <div className="mx-auto aspect-[4/5] w-full max-w-[16rem] overflow-hidden rounded-3xl sm:max-w-xs md:mr-0 md:max-w-sm">
        <ProductImage name={product.name} image={image} palette={product.palette} filter={color?.imageFilter} />
      </div>

      <div>
        {info}
        <AddToCart product={product} colorId={colorId} onColorChange={setColorId} />
        {extra}
      </div>
    </div>
  );
}
