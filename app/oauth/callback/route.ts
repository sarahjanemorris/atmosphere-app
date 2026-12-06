import { NextRequest, NextResponse } from "next/server";
import { getOAuthClient } from "@/lib/auth/client";
import { setSession } from "@/lib/auth/session";
import { getTap } from "@/lib/tap";

export async function GET(request: NextRequest) {
  const client = await getOAuthClient();
  const { session } = await client.callback(request.nextUrl.searchParams);
  await setSession(session.did);

  // Ask Tap to follow this account so its statuses reach the webhook. Adding
  // an account Tap already follows is harmless. If Tap is down, still sign in.
  try {
    await getTap().addRepos([session.did]);
  } catch (err) {
    console.warn(`Could not ask Tap to follow ${session.did}:`, err);
  }
  // Relative redirect: keeps the browser on the address it used (127.0.0.1),
  // where the session cookie lives. request.url can say "localhost" in dev.
  return new NextResponse(null, { status: 303, headers: { Location: "/" } });
}
