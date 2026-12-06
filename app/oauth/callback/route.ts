import { NextRequest, NextResponse } from "next/server";
import { getOAuthClient } from "@/lib/auth/client";
import { setSession } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  const client = await getOAuthClient();
  const { session } = await client.callback(request.nextUrl.searchParams);
  await setSession(session.did);
  // Relative redirect: keeps the browser on the address it used (127.0.0.1),
  // where the session cookie lives. request.url can say "localhost" in dev.
  return new NextResponse(null, { status: 303, headers: { Location: "/" } });
}
