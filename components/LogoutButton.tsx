// Posts to /oauth/logout, which ends the session and returns to the home page.
export function LogoutButton() {
  return (
    <form action="/oauth/logout" method="post">
      <button
        type="submit"
        className="text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
      >
        Sign out
      </button>
    </form>
  );
}
