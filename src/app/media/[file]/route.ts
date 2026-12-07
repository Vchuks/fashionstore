import { MEDIA_TYPES, readPhoto } from "@/lib/server/media-store";

// Serves product photos uploaded in the admin.
export async function GET(_req: Request, ctx: RouteContext<"/media/[file]">) {
  const { file } = await ctx.params;
  const bytes = await readPhoto(file);
  if (!bytes) return new Response("Not found", { status: 404 });
  const ext = file.split(".").pop()!;
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": MEDIA_TYPES[ext],
      // File names are random and never reused, so browsers can keep them for a year.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
