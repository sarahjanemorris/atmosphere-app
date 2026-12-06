import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getOAuthClient } from "@/lib/auth/client";
import { canPost, savePostSettings } from "@/lib/post";

// Saves "post to Bluesky when I change my status" and "include a quote".
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { postStatus, includeQuote } = await request.json();
  if (typeof postStatus !== "boolean" || typeof includeQuote !== "boolean") {
    return NextResponse.json({ error: "Expected true or false" }, { status: 400 });
  }

  if (postStatus) {
    const client = await getOAuthClient();
    const oauthSession = await client.restore(session.did);
    if (!(await canPost(oauthSession))) {
      return NextResponse.json({ ok: false, reason: "no-permission" }, { status: 409 });
    }
  }

  // A quote only makes sense with posting on.
  const settings = { postStatus, includeQuote: postStatus && includeQuote };
  await savePostSettings(session.did, settings);
  return NextResponse.json({ ok: true, ...settings });
}
