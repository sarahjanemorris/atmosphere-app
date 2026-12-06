import type { OAuthSession } from "@atproto/oauth-client-node";
import { getDb } from "@/lib/db";
import { canWrite } from "@/lib/permissions";
import { quoteForStatus, type Quote } from "@/lib/quotes";

// Posts "Hey Bluesky, here's how I'm feeling: 🔥" to the user's Bluesky feed
// when they change their status, optionally with a ZenQuotes quote that fits
// the emoji's theme.

const MAX_POST_GRAPHEMES = 300;
const ATTRIBUTION = "Quote via ZenQuotes";
const ATTRIBUTION_LINK_TEXT = "ZenQuotes";
const ATTRIBUTION_URL = "https://zenquotes.io/";

export type PostSettings = { postStatus: boolean; includeQuote: boolean };

export type PostResult =
  | { ok: true; uri: string; quote: Quote | null }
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

function withQuote(emoji: string, quote: Quote): string {
  return `${intro(emoji)}\n\n“${quote.text}” — ${quote.author}\n\n${ATTRIBUTION}`;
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

export async function buildPost(emoji: string, includeQuote: boolean) {
  // Prefer a quote whose theme fits the emoji (see lib/emoji-themes.ts).
  const found = includeQuote
    ? await quoteForStatus(emoji, (q) => graphemeCount(withQuote(emoji, q)) <= MAX_POST_GRAPHEMES)
    : null;
  const quote = found?.quote ?? null;
  if (!quote) return { text: intro(emoji), facets: [] as Facet[], quote: null };
  const text = withQuote(emoji, quote);
  return { text, facets: [linkFacet(text, ATTRIBUTION_LINK_TEXT, ATTRIBUTION_URL)], quote };
}

// Call after the user sets a status. Does nothing unless they turned it on.
export async function postStatusIfEnabled(
  session: OAuthSession,
  did: string,
  emoji: string,
): Promise<PostResult | null> {
  const settings = await getPostSettings(did);
  if (!settings.postStatus) return null;
  if (!(await canPost(session))) return { ok: false, reason: "no-permission" };

  const { text, facets, quote } = await buildPost(emoji, settings.includeQuote);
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
  return { ok: true, uri: body.uri, quote };
}
