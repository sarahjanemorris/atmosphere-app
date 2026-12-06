// Posts to /oauth/logout, which ends the session and returns to the home page.
export function LogoutButton() {
  return (
    <form action="/oauth/logout" method="post">
      <button type="submit" className="pill normal-case tracking-normal">
        Sign out
      </button>
    </form>
  );
}
