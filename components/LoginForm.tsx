// Posts to /oauth/login, which redirects to the user's sign-in page.
export function LoginForm() {
  return (
    <form action="/oauth/login" method="post" className="space-y-4">
      <div>
        <label
          htmlFor="handle"
          className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
        >
          Handle
        </label>
        <input
          id="handle"
          name="handle"
          type="text"
          placeholder="you.bsky.social"
          required
          autoComplete="username"
          className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      <button
        type="submit"
        className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors"
      >
        Sign in
      </button>
    </form>
  );
}
