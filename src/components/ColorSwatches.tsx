"use client";

import type { ProductColor } from "@/data/products";

// Round colour buttons. The selected one gets a dark ring.
export function ColorSwatches({
  colors,
  value,
  onChange,
  size = "md",
}: {
  colors: ProductColor[];
  value?: string;
  onChange: (id: string) => void;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "h-7 w-7" : "h-9 w-9";
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {colors.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={value === c.id}
          aria-label={c.name}
          title={c.name}
          onClick={() => onChange(c.id)}
          className={`${dim} rounded-full border border-black/15 ring-offset-2 transition ${
            value === c.id ? "ring-2 ring-stone-900" : "hover:ring-2 hover:ring-stone-300"
          }`}
          style={{ backgroundColor: c.swatch }}
        />
      ))}
    </div>
  );
}
