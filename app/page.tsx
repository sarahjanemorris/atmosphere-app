import { getSession } from "@/lib/auth/session";
import { LoginForm } from "@/components/LoginForm";
import { LogoutButton } from "@/components/LogoutButton";
import { StatusComposer } from "@/components/StatusComposer";
import { getAccountStatus } from "@/lib/db/queries";
import { getProfileSync } from "@/lib/profile";
import { getPostSettings } from "@/lib/post";
import { APP_NAME, APP_URL } from "@/lib/app-name";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; handle?: string }>;
}) {
  const { error, handle } = await searchParams;
  const session = await getSession();
  const accountStatus = session ? await getAccountStatus(session.did) : null;
  const profileSync = session ? await getProfileSync(session.did) : null;
  const postSettings = session ? await getPostSettings(session.did) : null;

  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-10 sm:py-16">
        <header className="mb-8 text-center">
          <h1 className="goo-headline text-5xl leading-tight sm:text-6xl">{APP_NAME}</h1>
          <p className="mt-2 text-lg font-medium text-ink-soft">
            Share your status on Bluesky ✨
          </p>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-fuchsia-700">
            Powered by the{" "}
            <a href="https://atproto.com/" className="underline hover:text-pink">
              Atmosphere
            </a>
          </p>
        </header>

        <section className="retro-window">
          <div className="retro-window-bar">
            <span>{session ? "Your status" : "Sign in"}</span>
            {session ? <LogoutButton /> : <span>Bluesky</span>}
          </div>
          <div className="p-5 sm:p-6">
            {session ? (
              <StatusComposer
                did={session.did}
                currentStatus={accountStatus?.status ?? null}
                defaults={{
                  showInName: profileSync?.enabled ?? false,
                  postStatus: postSettings?.postStatus ?? false,
                  includeQuote: postSettings?.includeQuote ?? false,
                  includeLink: postSettings?.includeLink ?? true,
                }}
                appUrl={APP_URL}
              />
            ) : (
              <LoginForm error={error} handle={handle} />
            )}
          </div>
        </section>
      </main>

      <footer className="px-4 pb-10 text-center text-sm text-ink-soft">
        Built with <span className="text-pink">♥</span> by{" "}
        <a href="https://sarahjanemorr.is/" className="underline hover:text-pink">
          SJ Morris
        </a>
      </footer>
    </div>
  );
}
