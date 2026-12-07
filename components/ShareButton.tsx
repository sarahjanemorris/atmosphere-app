import { APP_NAME } from "@/lib/app-name";

// Opens Bluesky's post window with a ready-made recommendation, which the
// person can edit before posting.
export function ShareButton({ appUrl, className = "pill" }: { appUrl: string; className?: string }) {
  const text = `I've been sharing my mood on Bluesky with ${APP_NAME} ✨ Pick an emoji, get a quote to match. Try it: ${appUrl}`;
  return (
    <a
      href={`https://bsky.app/intent/compose?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noreferrer"
      className={className}
    >
      💌 Share {APP_NAME} with friends
    </a>
  );
}
