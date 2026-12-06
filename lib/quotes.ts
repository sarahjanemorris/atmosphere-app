import { getDb } from "@/lib/db";
import { matchesTheme } from "@/lib/emoji-themes";

// Quotes from ZenQuotes (https://zenquotes.io/). The free API allows 5
// requests per 30 seconds per server and asks apps to fetch a batch and reuse
// it. We fetch a batch of 50 at startup and hourly, in the background, and
// add it to a collection in the database (newest 1,000 kept), so there are
// enough quotes to find one that fits the status emoji. Free use requires a
// link back to https://zenquotes.io/, which lib/post.ts adds to every post
// with a quote.

export type Quote = { text: string; author: string };

const QUOTES_URL = "https://zenquotes.io/api/quotes";
const REFRESH_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 10_000;
const MAX_STORED = 1000;

let lastFetchedAt = 0;
let inFlight: Promise<void> | null = null;

function parseQuotes(data: unknown): Quote[] {
  if (!Array.isArray(data)) return [];
  return (
    data
      .filter((d) => typeof d?.q === "string" && typeof d?.a === "string")
      // When rate limited, ZenQuotes returns a notice in place of quotes.
      .filter((d) => !/zenquotes\.io/i.test(d.q) && d.a !== "zenquotes.io")
      .map((d) => ({ text: d.q.trim(), author: d.a.trim() }))
  );
}

async function saveQuotes(quotes: Quote[]) {
  const db = getDb();
  const addedAt = new Date().toISOString();
  await db
    .insertInto("quote")
    .values(quotes.map((q) => ({ ...q, addedAt })))
    .onConflict((oc) => oc.column("text").doNothing())
    .execute();
  // Keep only the newest MAX_STORED quotes.
  await db
    .deleteFrom("quote")
    .where("text", "not in", (qb) =>
      qb.selectFrom("quote").select("text").orderBy("addedAt", "desc").limit(MAX_STORED),
    )
    .execute();
}

// Fetches a fresh batch. Never throws; on failure the stored quotes remain.
function refresh(): Promise<void> {
  inFlight ??= (async () => {
    const started = Date.now();
    try {
      const res = await fetch(QUOTES_URL, {
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: unknown = await res.json();
      const quotes = parseQuotes(data);
      if (!quotes.length) {
        const first = Array.isArray(data) ? data[0]?.q : undefined;
        throw new Error(`no usable quotes in response${first ? `: "${first}"` : ""}`);
      }
      await saveQuotes(quotes);
      lastFetchedAt = Date.now();
    } catch (err) {
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      console.warn(`Fetching quotes from ZenQuotes failed after ${seconds}s:`, err);
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

// Called once at server startup: fetch now, then refresh hourly.
export function startQuoteRefresh() {
  void refresh();
  setInterval(() => void refresh(), REFRESH_MS).unref();
}

// The stored quote with this text, if any. Used to check a quote sent back by
// the browser after a preview, so only real ZenQuotes quotes get posted.
export async function findStoredQuote(text: string): Promise<Quote | null> {
  const row = await getDb()
    .selectFrom("quote")
    .select(["text", "author"])
    .where("text", "=", text)
    .executeTakeFirst();
  return row ?? null;
}

async function storedQuotes(): Promise<Quote[]> {
  return getDb().selectFrom("quote").select(["text", "author"]).execute();
}

function pick<T>(items: T[]): T | null {
  return items.length ? items[Math.floor(Math.random() * items.length)] : null;
}

// A quote that fits both `fits` (e.g. post length) and the emoji's theme, or
// any quote that fits if none matches the theme, or null if there are none.
export async function quoteForStatus(
  emoji: string,
  fits: (q: Quote) => boolean,
): Promise<{ quote: Quote; themed: boolean } | null> {
  let quotes = await storedQuotes();
  if (!quotes.length) {
    await refresh(); // nothing stored yet: wait for the first batch
    quotes = await storedQuotes();
  } else if (Date.now() - lastFetchedAt > REFRESH_MS) {
    void refresh(); // refresh in the background, use what's stored now
  }

  const usable = quotes.filter(fits);
  const themed = pick(usable.filter((q) => matchesTheme(emoji, q.text)));
  if (themed) return { quote: themed, themed: true };
  const any = pick(usable);
  return any ? { quote: any, themed: false } : null;
}
