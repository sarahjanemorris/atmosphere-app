const MESSAGES: Record<string, string> = {
  "missing-handle": "Enter your handle to sign in.",
  handle: "Couldn't find that account. Check your handle, for example you.bsky.social.",
  cancelled: "Sign-in was cancelled.",
  signin: "Sign-in didn't finish. Please try again.",
};

interface LoginFormProps {
  error?: string;
  handle?: string;
}

// Posts to /oauth/login, which redirects to the user's sign-in page.
export function LoginForm({ error, handle }: LoginFormProps) {
  const message = error ? (MESSAGES[error] ?? MESSAGES.signin) : null;

  return (
    <form action="/oauth/login" method="post" className="space-y-5">
      <p className="retro-kicker">Hi there</p>
      <p className="text-ink-soft">
        Sign in with your Bluesky account to share how you’re feeling.
      </p>
      {message && (
        <p
          role="alert"
          className="rounded-2xl border-2 border-pink/40 bg-muted px-4 py-2 text-sm font-medium"
        >
          {message}
        </p>
      )}
      <div>
        <label htmlFor="handle" className="mb-1 block text-sm font-bold">
          Your handle
        </label>
        <input
          id="handle"
          name="handle"
          type="text"
          placeholder="you.bsky.social"
          defaultValue={handle}
          required
          autoComplete="username"
          className="w-full rounded-full border-2 border-ink bg-white px-4 py-3 text-ink shadow-[3px_3px_0_var(--color-ink)] placeholder:text-ink-soft/60 focus:outline-none focus:ring-4 focus:ring-pink/30"
        />
      </div>
      <button type="submit" className="goo-btn goo-btn-pink w-full">
        Sign in ⭐
      </button>
    </form>
  );
}
