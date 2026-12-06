import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getOAuthClient } from "@/lib/auth/client";
import { getAccountStatus } from "@/lib/db/queries";
import { setProfileSync } from "@/lib/profile";

// Turns "show my status in my Bluesky name" on or off.
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { enabled, status } = await request.json();
  if (typeof enabled !== "boolean") {
    return NextResponse.json({ error: "enabled must be true or false" }, { status: 400 });
  }

  const client = await getOAuthClient();
  const oauthSession = await client.restore(session.did);
  // Prefer the emoji on screen: the database only has it once Tap delivers it.
  const current =
    typeof status === "string" ? status : ((await getAccountStatus(session.did))?.status ?? null);

  const result = await setProfileSync(oauthSession, session.did, enabled, current);
  return NextResponse.json(result, { status: result.ok ? 200 : 409 });
}
