import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { cache } from "react";
import { prisma } from "@/lib/db";

if (!process.env.AUTH_SECRET && process.env.NODE_ENV === "production") {
  throw new Error(
    "AUTH_SECRET must be set in production — refusing to sign sessions with a default secret.",
  );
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

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}
