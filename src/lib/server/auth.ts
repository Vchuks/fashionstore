// Simple single-password admin login for small stores.
// Set ADMIN_PASSWORD (and ideally ADMIN_SESSION_SECRET) in .env.local before giving this to a client.

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const SESSION_COOKIE = "admin_session";
export const DEMO_PASSWORD = "demo-admin";

export const usingDemoPassword = !process.env.ADMIN_PASSWORD;
const password = process.env.ADMIN_PASSWORD || DEMO_PASSWORD;
const secret = process.env.ADMIN_SESSION_SECRET || `session:${password}`;

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function sessionToken() {
  return createHmac("sha256", secret).update("admin-session-v1").digest("hex");
}

export function checkPassword(attempt: string) {
  return safeEqual(attempt, password);
}

export async function isAdmin() {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return !!value && safeEqual(value, sessionToken());
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
