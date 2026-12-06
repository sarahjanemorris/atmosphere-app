// Next.js runs register() once when the server starts.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { migrateToLatest } = await import("@/lib/db");
    await migrateToLatest();
  }
}
