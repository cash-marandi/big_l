import { cookies } from "next/headers";
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { store, isConnected, connectDB, type User } from "@/lib/db";

const SESSION_COOKIE = "sg_session";
const SESSION_DAYS = 7;

/* ----------------------------- Password helpers ---------------------------- */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, "hex");
  if (keyBuffer.length !== derived.length) return false;
  return timingSafeEqual(keyBuffer, derived);
}

/* ------------------------------ Session helpers ---------------------------- */

export async function createSession(userId: string, opts: { secure?: boolean } = {}): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  store.insert("sessions", { userId, token, expiresAt: expiresAt.toISOString() });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: opts.secure ?? process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) store.removeWhere("sessions", (s) => s.token === token);
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<Omit<User, "passwordHash"> | null> {
  // Lazy reconnect if the store wasn't ready at startup.
  if (!isConnected()) {
    try { await connectDB(); } catch { /* ignore */ }
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = store.findOne("sessions", (s) => s.token === token);
  if (!session) return null;

  if (new Date(session.expiresAt).getTime() < Date.now()) {
    store.remove("sessions", session.id);
    return null;
  }

  const user = store.get<User>("users", session.userId);
  if (!user || !user.active) return null;

  const { passwordHash: _ph, ...safe } = user;
  return safe;
}

/* --------------------------- Authorization helpers ------------------------- */

export type Role = "ADMIN" | "ENGINEER" | "STAFF" | "CLIENT";

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) { super(message); this.status = status; }
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw new AuthError("Not authenticated", 401);
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new AuthError("Administrator access required", 403);
  return user;
}

export async function logActivity(userId: string | null, action: string, entity?: string, entityId?: string, meta?: unknown) {
  try {
    store.insert("activityLogs", { userId, action, entity: entity ?? null, entityId: entityId ?? null, meta: meta ? JSON.stringify(meta) : null });
  } catch { /* never break the request */ }
}