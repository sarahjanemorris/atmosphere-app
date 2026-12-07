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
          <p className="mx-auto mt-3 max-w-sm text-lg font-medium leading-snug text-ink-soft">
            Pick an emoji. Get a quote that matches your mood. Tell Bluesky how you’re{" "}
            <em>really</em> doing.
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

        {!session && <HowItWorks />}
      </main>

      <footer className="mx-auto max-w-md px-4 pb-10 text-center text-sm leading-relaxed text-ink-soft">
        <p>
          {APP_NAME} is a tiny, joyful experiment built on the{" "}
          <a href="https://atproto.com/" className="font-semibold underline hover:text-pink">
            Atmosphere
          </a>
          , the open network behind Bluesky. Your status is saved to your own account, not ours.
        </p>
        <p className="mt-2">
          Made just for fun in Brooklyn by{" "}
          <a href="https://sarahjanemorr.is/" className="font-semibold underline hover:text-pink">
            SJ Morris
          </a>{" "}
          🗽
        </p>
      </footer>
    </div>
  );
}

const STEPS = [
  { emoji: "🔥", title: "Pick your mood", text: "Choose the emoji that says it best.", tilt: "-rotate-1" },
  { emoji: "✨", title: "Get a quote to match", text: "We find a little wisdom that fits the vibe.", tilt: "rotate-1" },
  {
    emoji: "💙",
    title: "Share it on Bluesky",
    text: "Post it, wear it in your name, or both. You always see a preview first.",
    tilt: "-rotate-[0.5deg]",
  },
];

// Shown to signed-out visitors under the sign-in box.
function HowItWorks() {
  return (
    <section className="mt-12" aria-labelledby="how-it-works">
      <h2 id="how-it-works" className="retro-kicker">
        How it works
      </h2>
      <ol className="mt-5 space-y-4">
        {STEPS.map((step, i) => (
          <li key={step.title} className={`goo-stat flex items-start gap-4 ${step.tilt}`}>
            <span className="text-3xl" aria-hidden>
              {step.emoji}
            </span>
            <div>
              <p className="font-bold">
                {i + 1}. {step.title}
              </p>
              <p className="text-ink-soft">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
