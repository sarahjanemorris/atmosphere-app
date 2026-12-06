import { cookies } from "next/headers";
import { getIronSession } from "iron-session";

type SessionData = { did?: string };

function cookieSecret(): string {
  const secret = process.env.COOKIE_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("COOKIE_SECRET must be set (at least 32 characters)");
  }
  return "development-only-cookie-secret-change-me";
}

async function ironSession() {
  return getIronSession<SessionData>(await cookies(), {
    cookieName: "sid",
    password: cookieSecret(),
    cookieOptions: { secure: process.env.NODE_ENV === "production" },
  });
}

// The signed-in user, or null. The cookie is encrypted, so it can't be forged.
export async function getSession(): Promise<{ did: string } | null> {
  const session = await ironSession();
  return session.did ? { did: session.did } : null;
}

export async function setSession(did: string): Promise<void> {
  const session = await ironSession();
  session.did = did;
  await session.save();
}

export async function clearSession(): Promise<void> {
  const session = await ironSession();
  session.destroy();
}
