import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { cache } from "react";
import { prisma } from "@/lib/db";

/**
 * In production the signing key must be a real secret: not missing, not the
 * .env.example placeholder, and long enough that it can't be guessed —
 * otherwise anyone could forge an admin session.
 */
export function authSecretProblem(value: string | undefined): string | null {
  if (!value) return "AUTH_SECRET must be set in production";
  if (/^(change-me|changeme|secret|dev-insecure-secret-change-me)$/i.test(value.trim())) {
    return "AUTH_SECRET is still the example placeholder";
  }
  if (value.length < 32) return "AUTH_SECRET must be at least 32 characters";
  return null;
}

if (process.env.NODE_ENV === "production") {
  const problem = authSecretProblem(process.env.AUTH_SECRET);
  if (problem) throw new Error(`${problem} — refusing to sign sessions with a weak secret.`);
}

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET || "dev-insecure-secret-change-me",
);
const COOKIE = "session";

// storeId is "" for the admin (who owns no store); isAdmin gates the /admin panel.
export type Session = { userId: string; storeId: string; isAdmin: boolean };

export async function createSession(payload: Session): Promise<void> {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

/**
 * The signed-in user, or null. Besides checking the cookie's signature, this
 * re-reads the user from the database on every request (once per request,
 * via React's cache) so that:
 *  - a password change or admin reset logs out every session issued before it;
 *  - a deleted user/store, or a changed role, takes effect immediately instead
 *    of living on in a 7-day cookie.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  let userId: string;
  let issuedAt: number;
  try {
    const { payload } = await jwtVerify(token, secret);
    userId = String(payload.userId);
    issuedAt = typeof payload.iat === "number" ? payload.iat : 0;
  } catch {
    return null;
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, isAdmin: true, storeId: true, passwordChangedAt: true },
  });
  if (!user) return null;
  if (!sessionStillValid(issuedAt, user.passwordChangedAt)) return null;
  return { userId: user.id, storeId: user.storeId ?? "", isAdmin: user.isAdmin };
});

/** A session (JWT `iat`, seconds) is valid only if issued at or after the last
 * password change. JWT times are whole seconds, so compare in seconds. */
export function sessionStillValid(issuedAtSec: number, passwordChangedAt: Date | null): boolean {
  if (!passwordChangedAt) return true;
  return issuedAtSec >= Math.floor(passwordChangedAt.getTime() / 1000);
}

/**
 * Gate server components / actions behind the single admin account. Redirects
 * to /login when signed out and to /dashboard when a non-admin reaches it.
 * Returns the admin session (storeId is null for the admin).
 */
export async function requireAdmin(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.isAdmin) redirect("/dashboard");
  return session;
}

/**
 * Gate store-owner pages and server actions. Redirects to /login when signed
 * out, and to /admin when the admin account reaches a store-only route (the
 * admin owns no store, so `storeId` is empty).
 */
export async function requireStoreOwner(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.isAdmin) redirect("/admin");
  if (!session.storeId) redirect("/login");
  return session;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}
