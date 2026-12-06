import { getSession } from "@/lib/auth/session";
import { LoginForm } from "@/components/LoginForm";
import { LogoutButton } from "@/components/LogoutButton";
import { StatusPicker } from "@/components/StatusPicker";
import { getAccountStatus } from "@/lib/db/queries";
import { getProfileSync } from "@/lib/profile";
import { ProfileSyncToggle } from "@/components/ProfileSyncToggle";
import { getPostSettings } from "@/lib/post";
import { PostSettings } from "@/components/PostSettings";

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
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
      <main className="w-full max-w-md mx-auto p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Statusphere
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Set your status on the Atmosphere
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6">
          {session ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Signed in
                </p>
                <LogoutButton />
              </div>
              <StatusPicker currentStatus={accountStatus?.status} />
              <ProfileSyncToggle
                initialEnabled={profileSync?.enabled ?? false}
                currentStatus={accountStatus?.status}
              />
              <PostSettings
                initialPostStatus={postSettings?.postStatus ?? false}
                initialIncludeQuote={postSettings?.includeQuote ?? false}
              />
            </div>
          ) : (
            <LoginForm error={error} handle={handle} />
          )}
        </div>
      </main>
    </div>
  );
}
