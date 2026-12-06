// Random quotes from ZenQuotes (https://zenquotes.io/). The free API allows 5
// requests per 30 seconds per server and asks apps to fetch a batch and reuse
// it, so we keep 50 quotes for an hour. Free use requires a link back to
// https://zenquotes.io/, which lib/post.ts adds to every post with a quote.

export type Quote = { text: string; author: string };

const QUOTES_URL = "https://zenquotes.io/api/quotes";
const REFRESH_MS = 60 * 60 * 1000;

let cache: { quotes: Quote[]; fetchedAt: number } | null = null;

async function loadQuotes(): Promise<Quote[]> {
  if (cache && Date.now() - cache.fetchedAt < REFRESH_MS) return cache.quotes;
  try {
    const res = await fetch(QUOTES_URL, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: unknown = await res.json();
    const quotes = Array.isArray(data)
      ? data
          .filter((d) => typeof d?.q === "string" && typeof d?.a === "string")
          // When rate limited, ZenQuotes returns a notice in place of a quote.
          .filter((d) => !/zenquotes\.io/i.test(d.q) && d.a !== "zenquotes.io")
          .map((d) => ({ text: d.q.trim(), author: d.a.trim() }))
      : [];
    if (quotes.length) cache = { quotes, fetchedAt: Date.now() };
  } catch (err) {
    console.warn("Fetching quotes from ZenQuotes failed:", err);
  }
  // On failure, keep using the last batch if there is one.
  return cache?.quotes ?? [];
}

// A random quote for which `fits` returns true, or null if none is available.
export async function randomQuote(fits: (q: Quote) => boolean): Promise<Quote | null> {
  const candidates = (await loadQuotes()).filter(fits);
  if (!candidates.length) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
