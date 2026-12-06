import { NextRequest, NextResponse } from "next/server";
import { getOAuthClient } from "@/lib/auth/client";
import { clearSession, getSession } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (session) {
    const client = await getOAuthClient();
    await client.revoke(session.did).catch(() => {});
  }
  await clearSession();
  // Relative redirect: keeps the browser on the address it used (127.0.0.1),
  // where the session cookie lives. request.url can say "localhost" in dev.
  return new NextResponse(null, { status: 303, headers: { Location: "/" } });
}
