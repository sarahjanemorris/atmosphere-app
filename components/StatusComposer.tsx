"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { StatusPicker } from "@/components/StatusPicker";

type Quote = { text: string; author: string };

type NamePreview =
  | { ok: true; current: string; next: string }
  | { ok: false; reason: string }
  | null;

type PostPreview = {
  canPost: boolean;
  text: string | null;
  quote: Quote | null;
  themed: boolean;
  noQuote: boolean;
} | null;

type Preview = { name: NamePreview; post: PostPreview };

const NAME_PROBLEMS: Record<string, string> = {
  "no-permission":
    "The app needs permission to update your profile. Sign out and sign in again to allow it.",
  "no-display-name": "Set a display name on Bluesky first, then the emoji can be added to it.",
  failed: "Couldn't update your Bluesky name.",
};

const POST_PROBLEMS: Record<string, string> = {
  "no-permission":
    "The app needs permission to post for you. Sign out and sign in again to allow it.",
  failed: "Couldn't post to Bluesky.",
};

interface StatusComposerProps {
  did: string;
  currentStatus: string | null;
  defaults: { showInName: boolean; postStatus: boolean; includeQuote: boolean };
}

export function StatusComposer({ did, currentStatus, defaults }: StatusComposerProps) {
  const router = useRouter();
  const [emoji, setEmoji] = useState<string | null>(null);
  const [showInName, setShowInName] = useState(defaults.showInName);
  const [postStatus, setPostStatus] = useState(defaults.postStatus);
  const [includeQuote, setIncludeQuote] = useState(defaults.includeQuote);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState<React.ReactNode[]>([]);
  // The quote on screen, kept when other options change so it doesn't jump.
  const quote = useRef<Quote | null>(null);
  const [reroll, setReroll] = useState(0);

  const choices = { status: emoji, showInName, postStatus, includeQuote };

  useEffect(() => {
    if (!emoji) return;
    const controller = new AbortController();
    setPreviewing(true);
    fetch("/api/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...choices, quote: quote.current, newQuote: reroll > 0 }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((p: Preview) => {
        if (p.post?.quote) quote.current = p.post.quote;
        setPreview(p);
        setPreviewing(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error("Preview failed:", err);
        setPreview(null);
        setPreviewing(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emoji, showInName, postStatus, includeQuote, reroll]);

  function select(next: string) {
    if (next !== emoji) quote.current = null; // a new mood gets a new quote
    setReroll(0);
    setResults([]);
    setEmoji(next);
  }

  function cancel() {
    setEmoji(null);
    setPreview(null);
    quote.current = null;
  }

  async function confirm() {
    if (!emoji) return;
    setSaving(true);
    try {
      const res = await fetch("/api/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...choices, quote: quote.current }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      const lines: React.ReactNode[] = [`Your status is now ${emoji}.`];
      if (body.profile?.ok) lines.push(`Your Bluesky name is now “${body.profile.displayName}”.`);
      else if (body.profile) lines.push(NAME_PROBLEMS[body.profile.reason] ?? NAME_PROBLEMS.failed);
      if (body.post?.ok) {
        const rkey = String(body.post.uri).split("/").pop();
        lines.push(
          <>
            Posted to Bluesky.{" "}
            <a
              href={`https://bsky.app/profile/${did}/post/${rkey}`}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              View post
            </a>
          </>,
        );
      } else if (body.post) {
        lines.push(POST_PROBLEMS[body.post.reason] ?? POST_PROBLEMS.failed);
      }
      setResults(lines);
      cancel();
      router.refresh();
    } catch (err) {
      console.error("Failed to update status:", err);
      setResults(["Couldn't set your status. Please try again."]);
    } finally {
      setSaving(false);
    }
  }

  const busy = saving;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
          {currentStatus ? <>Your status: {currentStatus} · pick a new one</> : "Set your status"}
        </p>
        <StatusPicker selected={emoji} disabled={busy} onSelect={select} />
      </div>

      {results.length > 0 && !emoji && (
        <div className="rounded-lg bg-zinc-100 dark:bg-zinc-800 p-3 text-sm text-zinc-700 dark:text-zinc-300 space-y-1">
          {results.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      )}

      {emoji && (
        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
          <fieldset className="space-y-2" disabled={busy}>
            <legend className="text-sm text-zinc-500 dark:text-zinc-400 mb-2">
              Also share {emoji} on Bluesky
            </legend>
            <Checkbox checked={showInName} onChange={setShowInName}>
              Show it in my Bluesky name
            </Checkbox>
            <Checkbox checked={postStatus} onChange={setPostStatus}>
              Post a status update
            </Checkbox>
            <Checkbox checked={includeQuote} onChange={setIncludeQuote}>
              Post a quote that matches my mood
            </Checkbox>
          </fieldset>

          <div className={`space-y-3 ${previewing ? "opacity-60" : ""}`} aria-busy={previewing}>
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Preview</p>
            <PreviewItem label="Statusphere status">{emoji}</PreviewItem>
            <NamePreviewItem name={preview?.name ?? null} />
            {(postStatus || includeQuote) && (
              <PostPreviewItem
                post={preview?.post ?? null}
                loading={previewing && !preview?.post}
                onAnotherQuote={() => setReroll((n) => n + 1)}
                anotherDisabled={previewing || busy}
              />
            )}
          </div>

          <div className="flex gap-2">
            <button
              onClick={confirm}
              disabled={busy || previewing}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Saving…" : confirmLabel(postStatus || includeQuote)}
            </button>
            <button
              onClick={cancel}
              disabled={busy}
              className="rounded-lg px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function confirmLabel(posting: boolean) {
  return posting ? "Set status and post" : "Set status";
}

function Checkbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-blue-600"
      />
      {children}
    </label>
  );
}

function PreviewItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="text-sm">
      <p className="text-xs uppercase tracking-wide text-zinc-400 dark:text-zinc-500">{label}</p>
      <div className="text-zinc-800 dark:text-zinc-200">{children}</div>
    </div>
  );
}

function NamePreviewItem({ name }: { name: NamePreview }) {
  if (!name) return null;
  if (!name.ok) {
    return (
      <PreviewItem label="Bluesky name">
        <span className="text-amber-700 dark:text-amber-400">
          {NAME_PROBLEMS[name.reason] ?? NAME_PROBLEMS.failed}
        </span>
      </PreviewItem>
    );
  }
  return (
    <PreviewItem label="Bluesky name">
      {name.next === name.current ? (
        <>“{name.next}” (no change)</>
      ) : (
        <>
          <span className="text-zinc-400 line-through">{name.current}</span> → {name.next}
        </>
      )}
    </PreviewItem>
  );
}

function PostPreviewItem({
  post,
  loading,
  onAnotherQuote,
  anotherDisabled,
}: {
  post: PostPreview;
  loading: boolean;
  onAnotherQuote: () => void;
  anotherDisabled: boolean;
}) {
  if (loading || !post) {
    return <PreviewItem label="Bluesky post">Loading…</PreviewItem>;
  }
  return (
    <PreviewItem label="Bluesky post">
      {!post.canPost && (
        <p className="text-amber-700 dark:text-amber-400">{POST_PROBLEMS["no-permission"]}</p>
      )}
      {post.noQuote && (
        <p className="text-amber-700 dark:text-amber-400">
          No quote available right now, so the post won’t include one.
        </p>
      )}
      {post.text ? (
        <div className="mt-1 rounded-lg border border-zinc-200 dark:border-zinc-700 p-3 whitespace-pre-wrap">
          <PostText text={post.text} linked={!!post.quote} />
        </div>
      ) : (
        <p className="text-zinc-500">Nothing will be posted.</p>
      )}
      {post.quote && (
        <div className="mt-1 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>{post.themed ? "Picked to match your mood" : "No matching quote yet, so this one is random"}</span>
          <button
            onClick={onAnotherQuote}
            disabled={anotherDisabled}
            className="underline hover:text-zinc-700 dark:hover:text-zinc-200 disabled:opacity-50"
          >
            Try another quote
          </button>
        </div>
      )}
    </PreviewItem>
  );
}

// Shows the post text, with "ZenQuotes" linked as it will be on Bluesky.
function PostText({ text, linked }: { text: string; linked: boolean }) {
  const at = linked ? text.lastIndexOf("ZenQuotes") : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <a href="https://zenquotes.io/" target="_blank" rel="noreferrer" className="text-blue-600 underline">
        ZenQuotes
      </a>
      {text.slice(at + "ZenQuotes".length)}
    </>
  );
}
