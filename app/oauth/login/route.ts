import { NextRequest, NextResponse } from "next/server";
import { getOAuthClient } from "@/lib/auth/client";
import { redirectHome } from "@/lib/auth/redirect";
import { SCOPE } from "@/src/auth/scope";

// "@alice" or "alice" -> "alice.bsky.social"; full handles and DIDs unchanged.
function normalizeHandle(input: string): string {
  const handle = input.trim().replace(/^@/, "");
  if (handle.startsWith("did:") || handle.includes(".")) return handle;
  return `${handle}.bsky.social`;
}

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const input = form.get("handle");
  if (typeof input !== "string" || !input.trim()) {
    return redirectHome("missing-handle");
  }

  const handle = normalizeHandle(input);
  let url: URL;
  try {
    const client = await getOAuthClient();
    url = await client.authorize(handle, { scope: SCOPE });
  } catch (err) {
    console.warn(`Sign-in failed for "${handle}":`, err);
    return redirectHome("handle", { handle });
  }
  return NextResponse.redirect(url, { status: 303 });
}
