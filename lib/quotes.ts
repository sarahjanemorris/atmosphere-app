// Random quotes from ZenQuotes (https://zenquotes.io/). The free API allows 5
// requests per 30 seconds per server and asks apps to fetch a batch and reuse
// it, so we keep 50 quotes and refresh them hourly. Free use requires a link
// back to https://zenquotes.io/, which lib/post.ts adds to every post with a
// quote.
//
// ZenQuotes can be slow to answer, so quotes are fetched in the background
// (from instrumentation.ts at startup, then hourly) and posting uses whatever
// is cached. Only when nothing is cached yet does a post wait for a fetch.

export type Quote = { text: string; author: string };

const QUOTES_URL = "https://zenquotes.io/api/quotes";
const REFRESH_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 10_000;

let cache: { quotes: Quote[]; fetchedAt: number } | null = null;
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

// Fetches a fresh batch. Never throws; on failure the old batch is kept.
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
      cache = { quotes, fetchedAt: Date.now() };
    } catch (err) {
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      console.warn(
        `Fetching quotes from ZenQuotes failed after ${seconds}s` +
          (cache ? " (still using the previous batch):" : ":"),
        err,
      );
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

// A random quote for which `fits` returns true, or null if none is available.
export async function randomQuote(fits: (q: Quote) => boolean): Promise<Quote | null> {
  if (!cache) {
    await refresh();
  } else if (Date.now() - cache.fetchedAt > REFRESH_MS) {
    void refresh(); // stale: refresh in the background, use the old batch now
  }
  const candidates = (cache?.quotes ?? []).filter(fits);
  if (!candidates.length) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
