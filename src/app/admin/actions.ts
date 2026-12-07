"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkPassword, requireAdmin, sessionToken, SESSION_COOKIE } from "@/lib/server/auth";
import { setStatus } from "@/lib/server/orders-db";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order";

export async function loginAction(_prev: { error?: string } | undefined, formData: FormData) {
  const attempt = String(formData.get("password") ?? "");
  if (!checkPassword(attempt)) return { error: "Incorrect password." };

  (await cookies()).set(SESSION_COOKIE, sessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  redirect("/admin");
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

export async function updateStatusAction(formData: FormData) {
  await requireAdmin();
  const reference = String(formData.get("reference") ?? "");
  const status = String(formData.get("status") ?? "") as OrderStatus;
  const note = String(formData.get("note") ?? "").trim() || undefined;
  if (!reference || !ORDER_STATUSES.includes(status)) return;

  await setStatus(reference, status, note);
  revalidatePath("/admin");
  revalidatePath(`/admin/orders/${reference}`);
}
