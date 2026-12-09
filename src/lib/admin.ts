import { cookies } from "next/headers";

const DEFAULT_ADMIN_EMAILS = [
  "akimhansoltonkulov@gmail.com",
  "312agent007@gmail.com",
];

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "digdes_051119";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "051119_Dk_051119_Dk";
const ADMIN_COOKIE_NAME = "kido_admin_session";
const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || "kido_sess_051119_Dk_secret";
export const ADMIN_DB_SECRET =
  process.env.ADMIN_DB_SECRET || "kido_adm_051119_Dk_sec";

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
  return username.trim() === ADMIN_USERNAME && password === ADMIN_PASSWORD;
}

async function signValue(value: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(ADMIN_SESSION_SECRET),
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
  return signValue(payload);
}

export async function verifyAdminSessionCookie(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) return false;
    const dotIdx = token.lastIndexOf(".");
    if (dotIdx === -1) return false;
    const payload = token.slice(0, dotIdx);
    const expected = await signValue(payload);
    return token === expected;
  } catch {
    return false;
  }
}

export { ADMIN_COOKIE_NAME };
