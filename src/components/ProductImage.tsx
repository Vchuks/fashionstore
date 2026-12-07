type Props = {
  name: string;
  image?: string;
  palette: [string, string];
  className?: string;
  filter?: string; // CSS filter for recoloured colour options
};

// Shows the product photo, or a patterned colour tile when no photo is set yet.
export function ProductImage({ name, image, palette, className = "", filter }: Props) {
  if (image) {
    // object-contain: show the whole photo (shoppers need to see the full garment), on white.
    // The white is on the wrapper so a colour filter only changes the photo, not the background.
    return (
      <div className="h-full w-full bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={name} loading="lazy" className={`h-full w-full object-contain ${className}`} style={filter ? { filter } : undefined} />
      </div>
    );
  }
  const [a, b] = palette;
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <div
      role="img"
      aria-label={name}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
    >
      <svg className="absolute inset-0 h-full w-full opacity-20" aria-hidden="true">
        <defs>
          <pattern id={`p-${initials}-${a}`} width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="14" cy="14" r="5" fill="none" stroke="white" strokeWidth="2" />
            <path d="M0 0L28 28M28 0L0 28" stroke="white" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#p-${initials}-${a})`} />
      </svg>
      <span className="relative font-serif text-5xl font-semibold text-white/90 drop-shadow">{initials}</span>
    </div>
  );
}
