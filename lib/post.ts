import type { OAuthSession } from "@atproto/oauth-client-node";
import { getDb } from "@/lib/db";
import { canWrite } from "@/lib/permissions";
import { quoteForStatus, type Quote } from "@/lib/quotes";

// Builds and creates the Bluesky post for a status change. The user chooses
// what goes in it: the line "Hey Bluesky, here's how I'm feeling: 🔥", a
// ZenQuotes quote picked to match the emoji, or both.

const MAX_POST_GRAPHEMES = 300;
const ATTRIBUTION = "Quote via ZenQuotes";
const ATTRIBUTION_LINK_TEXT = "ZenQuotes";
const ATTRIBUTION_URL = "https://zenquotes.io/";

// The user's last choices, used as the defaults next time.
export type PostSettings = { postStatus: boolean; includeQuote: boolean };

export type PostResult =
  | { ok: true; uri: string }
  | { ok: false; reason: "no-permission" | "failed" };

export async function getPostSettings(did: string): Promise<PostSettings> {
  const row = await getDb()
    .selectFrom("post_settings")
    .selectAll()
    .where("did", "=", did)
    .executeTakeFirst();
  return { postStatus: row?.postStatus === 1, includeQuote: row?.includeQuote === 1 };
}

export async function savePostSettings(did: string, settings: PostSettings) {
  const values = {
    postStatus: settings.postStatus ? (1 as const) : (0 as const),
    includeQuote: settings.includeQuote ? (1 as const) : (0 as const),
  };
  await getDb()
    .insertInto("post_settings")
    .values({ did, ...values })
    .onConflict((oc) => oc.column("did").doUpdateSet(values))
    .execute();
}

export function canPost(session: OAuthSession) {
  return canWrite(session, "app.bsky.feed.post", "create");
}

function graphemeCount(text: string): number {
  return Array.from(new Intl.Segmenter().segment(text)).length;
}

function intro(emoji: string): string {
  return `Hey Bluesky, here's how I'm feeling: ${emoji}`;
}

function quoteLines(quote: Quote): string {
  return `“${quote.text}” — ${quote.author}\n\n${ATTRIBUTION}`;
}

type Facet = {
  index: { byteStart: number; byteEnd: number };
  features: { $type: "app.bsky.richtext.facet#link"; uri: string }[];
};

// Bluesky needs a "facet" (with UTF-8 byte offsets) to make text a link.
function linkFacet(text: string, linkText: string, uri: string): Facet {
  const bytes = (s: string) => new TextEncoder().encode(s).length;
  const start = text.lastIndexOf(linkText);
  const byteStart = bytes(text.slice(0, start));
  return {
    index: { byteStart, byteEnd: byteStart + bytes(linkText) },
    features: [{ $type: "app.bsky.richtext.facet#link", uri }],
  };
}

export type PostContent = { text: string; facets: Facet[] };

// The post's text, or null when there's nothing to post.
export function buildPost(
  emoji: string,
  includeIntro: boolean,
  quote: Quote | null,
): PostContent | null {
  const parts = [includeIntro ? intro(emoji) : null, quote ? quoteLines(quote) : null];
  const text = parts.filter(Boolean).join("\n\n");
  if (!text) return null;
  const facets = quote ? [linkFacet(text, ATTRIBUTION_LINK_TEXT, ATTRIBUTION_URL)] : [];
  return { text, facets };
}

// A quote matching the emoji's theme (see lib/emoji-themes.ts) that fits in a
// post alongside the intro line. `exclude` skips the quote shown last, for
// "try another quote".
export function pickQuote(emoji: string, exclude?: Quote | null) {
  return quoteForStatus(
    emoji,
    (q) =>
      q.text !== exclude?.text &&
      graphemeCount(`${intro(emoji)}\n\n${quoteLines(q)}`) <= MAX_POST_GRAPHEMES,
  );
}

export async function createPost(
  session: OAuthSession,
  did: string,
  { text, facets }: PostContent,
): Promise<PostResult> {
  if (!(await canPost(session))) return { ok: false, reason: "no-permission" };
  const record = {
    $type: "app.bsky.feed.post",
    text,
    createdAt: new Date().toISOString(),
    langs: ["en"],
    ...(facets.length ? { facets } : {}),
  };
  const res = await session.fetchHandler("/xrpc/com.atproto.repo.createRecord", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ repo: did, collection: "app.bsky.feed.post", record }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.warn(`Posting status for ${did} failed:`, res.status, body);
    return { ok: false, reason: res.status === 403 ? "no-permission" : "failed" };
  }
  return { ok: true, uri: body.uri };
}
