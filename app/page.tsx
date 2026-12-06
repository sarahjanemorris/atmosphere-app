import { getSession } from "@/lib/auth/session";
import { StatusForm } from "./status-form";

export default async function Home() {
  const session = await getSession();

  if (!session) {
    return (
      <main>
        <h1>Atmosphere App</h1>
        <form action="/oauth/login" method="post">
          <label>
            Handle{" "}
            <input name="handle" placeholder="you.bsky.social" required />
          </label>{" "}
          <button type="submit">Sign in</button>
        </form>
      </main>
    );
  }

  return (
    <main>
      <h1>Atmosphere App</h1>
      <p>Signed in as {session.did}</p>
      <StatusForm />
      <form action="/oauth/logout" method="post" style={{ marginTop: 24 }}>
        <button type="submit">Sign out</button>
      </form>
    </main>
  );
}
