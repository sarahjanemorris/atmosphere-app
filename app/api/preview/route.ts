import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getOAuthClient } from "@/lib/auth/client";
import { planName } from "@/lib/profile";
import { buildPost, canPost, pickQuote } from "@/lib/post";
import { findStoredQuote } from "@/lib/quotes";
import { matchesTheme } from "@/lib/emoji-themes";
import { parseChoices } from "@/lib/status-choices";

// Shows what setting a status will do, without changing anything: the new
// display name and the exact post. The browser sends the quote back when the
// user confirms, so the post matches the preview.
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const choices = parseChoices(body);
  if (!choices) {
    return NextResponse.json({ error: "Status is required" }, { status: 400 });
  }
  const { status, showInName, postStatus, includeQuote, includeLink } = choices;

  const client = await getOAuthClient();
  const oauthSession = await client.restore(session.did);

  const plan = await planName(oauthSession, session.did, showInName, status);
  const name = plan && (plan.ok ? { ok: true, current: plan.current, next: plan.next } : plan);

  let post = null;
  if (postStatus || includeQuote) {
    // Keep the quote already on screen unless the user asked for another.
    let quote = choices.quote && !body.newQuote ? await findStoredQuote(choices.quote.text) : null;
    let themed = quote ? matchesTheme(status, quote.text) : false;
    let noQuote = false;
    if (includeQuote && !quote) {
      const found = await pickQuote(status, choices.quote);
      quote = found?.quote ?? null;
      themed = found?.themed ?? false;
      noQuote = !found;
    }
    const content = buildPost(status, {
      intro: postStatus,
      quote: includeQuote ? quote : null,
      link: includeLink,
    });
    post = {
      canPost: await canPost(oauthSession),
      text: content?.text ?? null,
      quote: includeQuote ? quote : null,
      themed,
      noQuote,
    };
  }

  return NextResponse.json({ name, post });
}
