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
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
