import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { StatusPicker } from "@/components/StatusPicker";

export default async function Home() {
  const session = await getSession();

  if (!session) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <h1 className="mb-6 text-2xl font-semibold">Atmosphere App</h1>
        <form action="/oauth/login" method="post" className="flex gap-2">
          <input
            name="handle"
            placeholder="you.bsky.social"
            required
            className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
          >
            Sign in
          </button>
        </form>
      </main>
    );
  }

  const db = await getDb();
  const current = await db
    .selectFrom("status")
    .select("status")
    .where("authorDid", "=", session.did)
    .where("current", "=", 1)
    .executeTakeFirst();

  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <h1 className="mb-2 text-2xl font-semibold">Atmosphere App</h1>
      <p className="mb-8 text-sm text-zinc-500 dark:text-zinc-400">
        Signed in as {session.did}
      </p>
      <StatusPicker currentStatus={current?.status ?? null} />
      <form action="/oauth/logout" method="post" className="mt-8">
        <button
          type="submit"
          className="text-sm text-zinc-500 underline hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}
