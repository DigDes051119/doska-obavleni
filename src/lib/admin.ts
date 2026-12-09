const DEFAULT_ADMIN_EMAILS = [
  "akimhansoltonkulov@gmail.com",
  "312agent007@gmail.com",
];

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const extra = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const allowed = new Set([...DEFAULT_ADMIN_EMAILS, ...extra]);
  return allowed.has(email.trim().toLowerCase());
}
