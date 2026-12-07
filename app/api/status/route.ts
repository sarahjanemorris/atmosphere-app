import { NextRequest, NextResponse } from "next/server";
import { Client, type DatetimeString } from "@atproto/lex";
import { getSession } from "@/lib/auth/session";
import { getOAuthClient } from "@/lib/auth/client";
import * as xyz from "@/src/lexicons/xyz";
import { updateName } from "@/lib/profile";
import { buildPost, createPost, pickQuote, savePostSettings } from "@/lib/post";
import { findStoredQuote } from "@/lib/quotes";
import { parseChoices } from "@/lib/status-choices";

// Sets the status, then does what the user picked in the preview: update
// their Bluesky name, and post the status and/or a quote.
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const choices = parseChoices(await request.json());
  if (!choices) {
    return NextResponse.json({ error: "Status is required" }, { status: 400 });
  }
  const { status, showInName, postStatus, includeQuote, includeLink } = choices;
  const did = session.did;

  const client = await getOAuthClient();
  const oauthSession = await client.restore(did);
  const lexClient = new Client(oauthSession);

  const createdAt = new Date().toISOString() as DatetimeString;
  const res = await lexClient.create(xyz.statusphere.status, {
    status,
    createdAt,
  });

  // Remember these choices as the defaults for next time.
  await savePostSettings(did, { postStatus, includeQuote, includeLink });

  // The status is saved either way; these extras report their own failures.
  const profile = await updateName(oauthSession, did, showInName, status).catch((err) => {
    console.warn("Updating Bluesky name failed:", err);
    return { ok: false as const, reason: "failed" as const };
  });

  let post = null;
  if (postStatus || includeQuote) {
    // Post the quote from the preview; only quotes we fetched are accepted.
    let quote = null;
    if (includeQuote) {
      quote = choices.quote ? await findStoredQuote(choices.quote.text) : null;
      quote ??= (await pickQuote(status))?.quote ?? null;
    }
    const content = buildPost(status, { intro: postStatus, quote, link: includeLink });
    post = content
      ? await createPost(oauthSession, did, content).catch((err) => {
          console.warn("Posting status to Bluesky failed:", err);
          return { ok: false as const, reason: "failed" as const };
        })
      : null;
  }

  return NextResponse.json({
    success: true,
    uri: res.uri,
    profile,
    post,
  });
}
