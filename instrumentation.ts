// Next.js runs register() once when the server starts.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { migrateToLatest } = await import("@/lib/db");
    await migrateToLatest();

    // Load quotes in the background so posting doesn't wait for ZenQuotes.
    const { startQuoteRefresh } = await import("@/lib/quotes");
    startQuoteRefresh();
  }
}
