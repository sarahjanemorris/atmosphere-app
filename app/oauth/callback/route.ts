import { NextRequest, NextResponse } from "next/server";
import { getOAuthClient } from "@/lib/auth/client";
import { setSession } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  const client = await getOAuthClient();
  const { session } = await client.callback(request.nextUrl.searchParams);
  await setSession(session.did);
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
