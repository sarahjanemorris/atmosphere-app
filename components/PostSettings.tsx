"use client";

import { useState } from "react";

const REASONS: Record<string, string> = {
  "no-permission":
    "The app needs permission to post for you. Sign out and sign in again, then try once more.",
  failed: "Couldn't save that setting. Please try again.",
};

interface PostSettingsProps {
  initialPostStatus: boolean;
  initialIncludeQuote: boolean;
}

export function PostSettings({ initialPostStatus, initialIncludeQuote }: PostSettingsProps) {
  const [postStatus, setPostStatus] = useState(initialPostStatus);
  const [includeQuote, setIncludeQuote] = useState(initialIncludeQuote);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save(next: { postStatus: boolean; includeQuote: boolean }) {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/post-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const body = await res.json();
      if (body.ok) {
        setPostStatus(body.postStatus);
        setIncludeQuote(body.includeQuote);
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
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          checked={postStatus}
          disabled={loading}
          onChange={(e) => save({ postStatus: e.target.checked, includeQuote })}
          className="h-4 w-4 accent-blue-600"
        />
        Post to Bluesky when I change my status
      </label>
      <label
        className={`flex items-center gap-2 pl-6 text-sm ${
          postStatus ? "text-zinc-700 dark:text-zinc-300" : "text-zinc-400 dark:text-zinc-600"
        }`}
      >
        <input
          type="checkbox"
          checked={includeQuote}
          disabled={loading || !postStatus}
          onChange={(e) => save({ postStatus, includeQuote: e.target.checked })}
          className="h-4 w-4 accent-blue-600"
        />
        Include a random quote
      </label>
      {postStatus && (
        <p className="pl-6 text-xs text-zinc-500 dark:text-zinc-400">
          Posts “Hey Bluesky, here’s how I’m feeling: 🔥”.{" "}
          {includeQuote && (
            <>
              Inspirational quotes provided by{" "}
              <a
                href="https://zenquotes.io/"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                ZenQuotes API
              </a>
              .
            </>
          )}
        </p>
      )}
      {message && <p className="text-sm text-zinc-500 dark:text-zinc-400">{message}</p>}
    </div>
  );
}
