"use client";

import { useState } from "react";

const REASONS: Record<string, string> = {
  "no-permission":
    "The app needs permission to update your profile. Sign out and sign in again, then try once more.",
  "no-display-name": "Set a display name on Bluesky first, then try again.",
  failed: "Couldn't update your Bluesky name. Please try again.",
};

interface ProfileSyncToggleProps {
  initialEnabled: boolean;
  currentStatus?: string | null;
}

export function ProfileSyncToggle({ initialEnabled, currentStatus }: ProfileSyncToggleProps) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function toggle(next: boolean) {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/profile-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next, status: currentStatus ?? undefined }),
      });
      const body = await res.json();
      if (body.ok) {
        setEnabled(next);
        setMessage(`Your Bluesky name is now “${body.displayName}”.`);
      } else {
        setMessage(REASONS[body.reason] ?? REASONS.failed);
      }
    } catch {
      setMessage(REASONS.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
      <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          checked={enabled}
          disabled={loading}
          onChange={(e) => toggle(e.target.checked)}
          className="h-4 w-4 accent-blue-600"
        />
        Show my status in my Bluesky name
      </label>
      {message && (
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">{message}</p>
      )}
    </div>
  );
}
