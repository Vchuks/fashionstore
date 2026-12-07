// Shown in the admin when products come from the Fake Store API (read-only).
export function ApiSourceNotice() {
  return (
    <div className="rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
      <p className="font-semibold">These products load live from the Fake Store API, so they can&apos;t be edited here.</p>
      <p className="mt-1">
        To let the owner add and edit their own products, set <code className="rounded bg-white px-1">productSource</code> to{" "}
        <code className="rounded bg-white px-1">&quot;local&quot;</code> in <code className="rounded bg-white px-1">src/config/store.ts</code>.
      </p>
    </div>
  );
}
