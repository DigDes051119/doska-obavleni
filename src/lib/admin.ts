import { cookies } from "next/headers";
import { timingSafeEqualString } from "@/lib/security";

const DEFAULT_ADMIN_EMAILS = [
  "akimhansoltonkulov@gmail.com",
  "312agent007@gmail.com",
];

const ADMIN_COOKIE_NAME = "kido_admin_session";
const ADMIN_SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const ADMIN_DB_SECRET = process.env.ADMIN_DB_SECRET ?? "";

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const extra = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const allowed = new Set([...DEFAULT_ADMIN_EMAILS, ...extra]);
  return allowed.has(email.trim().toLowerCase());
}

export function verifyAdminCredentials(
  username: string,
  password: string
): boolean {
  const expectedUser = (process.env.ADMIN_USERNAME ?? "").trim();
  const expectedPass = process.env.ADMIN_PASSWORD ?? "";
  if (!expectedUser || !expectedPass) return false;
  if (username.length > 200 || password.length > 200) return false;

  const userOk = timingSafeEqualString(username.trim(), expectedUser);
  const passOk = timingSafeEqualString(password, expectedPass);
  return userOk && passOk;
}

async function signValue(value: string): Promise<string | null> {
  const sessionSecret = process.env.ADMIN_SESSION_SECRET ?? "";
  if (!sessionSecret) return null;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(sessionSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(value));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${value}.${hex}`;
}

export async function createAdminSessionToken(): Promise<string> {
  const payload = `admin:${Date.now()}`;
  const signed = await signValue(payload);
  if (!signed) {
    throw new Error("ADMIN_SESSION_SECRET is not configured");
  }
  return signed;
}

export async function verifyAdminSessionCookie(): Promise<boolean> {
  try {
    if (!process.env.ADMIN_SESSION_SECRET) return false;

    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) return false;

    const dotIdx = token.lastIndexOf(".");
    if (dotIdx === -1) return false;

    const payload = token.slice(0, dotIdx);
    const expected = await signValue(payload);
    if (!expected || !timingSafeEqualString(token, expected)) return false;

    if (!payload.startsWith("admin:")) return false;
    const ts = Number(payload.slice("admin:".length));
    const now = Date.now();
    if (!Number.isFinite(ts) || ts <= 0) return false;
    if (ts > now + 60_000) return false;
    if (now - ts > ADMIN_SESSION_MAX_AGE_MS) return false;

    return true;
  } catch {
    return false;
  }
}

export { ADMIN_COOKIE_NAME };
