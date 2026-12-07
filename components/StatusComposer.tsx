"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { StatusPicker } from "@/components/StatusPicker";
import { APP_NAME } from "@/lib/app-name";
import { ShareButton } from "@/components/ShareButton";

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
  appUrl: string;
  defaults: {
    showInName: boolean;
    postStatus: boolean;
    includeQuote: boolean;
    includeLink: boolean;
  };
}

export function StatusComposer({ did, currentStatus, appUrl, defaults }: StatusComposerProps) {
  const router = useRouter();
  const [emoji, setEmoji] = useState<string | null>(null);
  const [showInName, setShowInName] = useState(defaults.showInName);
  const [postStatus, setPostStatus] = useState(defaults.postStatus);
  const [includeQuote, setIncludeQuote] = useState(defaults.includeQuote);
  const [includeLink, setIncludeLink] = useState(defaults.includeLink);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState<React.ReactNode[]>([]);
  // The quote on screen, kept when other options change so it doesn't jump.
  const quote = useRef<Quote | null>(null);
  const [reroll, setReroll] = useState(0);

  const choices = { status: emoji, showInName, postStatus, includeQuote, includeLink };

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
  }, [emoji, showInName, postStatus, includeQuote, includeLink, reroll]);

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
  const posting = postStatus || includeQuote;

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="retro-kicker">Pick your mood</p>
          {currentStatus && (
            <p className="text-sm font-semibold text-ink-soft">
              Now: <span className="text-xl align-middle">{currentStatus}</span>
            </p>
          )}
        </div>
        <StatusPicker selected={emoji} disabled={busy} onSelect={select} />
      </div>

      {results.length > 0 && !emoji && (
        <div className="goo-stat space-y-1 text-sm font-medium" role="status">
          {results.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          <div className="pt-2">
            <ShareButton appUrl={appUrl} />
          </div>
        </div>
      )}

      {emoji && (
        <div className="space-y-5 border-t-2 border-dashed border-ink/15 pt-5">
          <fieldset className="space-y-2" disabled={busy}>
            <legend className="mb-2 text-sm font-bold uppercase tracking-[0.18em] text-pink-600">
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
            <div className="pl-8">
              <Checkbox checked={includeLink} onChange={setIncludeLink} disabled={!posting}>
                Add a link so friends can try {APP_NAME}
              </Checkbox>
            </div>
          </fieldset>

          <div
            className={`goo-stat space-y-4 transition-opacity ${previewing ? "opacity-60" : ""}`}
            aria-busy={previewing}
          >
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-fuchsia-700">
              👀 Preview
            </p>
            <PreviewItem label={`${APP_NAME} status`}>
              <span className="text-2xl">{emoji}</span>
            </PreviewItem>
            <NamePreviewItem name={preview?.name ?? null} />
            {posting && (
              <PostPreviewItem
                post={preview?.post ?? null}
                appUrl={appUrl}
                loading={previewing && !preview?.post}
                onAnotherQuote={() => setReroll((n) => n + 1)}
                anotherDisabled={previewing || busy}
              />
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={confirm}
              disabled={busy || previewing}
              className="goo-btn goo-btn-pink flex-1"
            >
              {saving ? "Saving…" : posting ? "Set status + post ⭐" : "Set status ⭐"}
            </button>
            <button onClick={cancel} disabled={busy} className="goo-btn goo-btn-white">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Checkbox({
  checked,
  onChange,
  disabled,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 font-medium ${disabled ? "opacity-40" : ""}`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 cursor-pointer accent-pink-500"
      />
      {children}
    </label>
  );
}

function PreviewItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-pink-600">{label}</p>
      <div className="mt-0.5 font-semibold">{children}</div>
    </div>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium text-orange-700">{children}</p>;
}

function NamePreviewItem({ name }: { name: NamePreview }) {
  if (!name) return null;
  if (!name.ok) {
    return (
      <PreviewItem label="Bluesky name">
        <Warning>{NAME_PROBLEMS[name.reason] ?? NAME_PROBLEMS.failed}</Warning>
      </PreviewItem>
    );
  }
  return (
    <PreviewItem label="Bluesky name">
      {name.next === name.current ? (
        <>“{name.next}” (no change)</>
      ) : (
        <>
          <span className="text-ink-soft/70 line-through">{name.current}</span> → {name.next}
        </>
      )}
    </PreviewItem>
  );
}

function PostPreviewItem({
  post,
  appUrl,
  loading,
  onAnotherQuote,
  anotherDisabled,
}: {
  post: PostPreview;
  appUrl: string;
  loading: boolean;
  onAnotherQuote: () => void;
  anotherDisabled: boolean;
}) {
  if (loading || !post) {
    return <PreviewItem label="Bluesky post">Loading…</PreviewItem>;
  }
  return (
    <PreviewItem label="Bluesky post">
      {!post.canPost && <Warning>{POST_PROBLEMS["no-permission"]}</Warning>}
      {post.noQuote && <Warning>No quote available right now, so the post won’t include one.</Warning>}
      {post.text ? (
        <div className="mt-1 whitespace-pre-wrap rounded-2xl border-2 border-ink bg-white p-4 font-normal shadow-[4px_4px_0_var(--color-ink)]">
          <PostText text={post.text} appUrl={appUrl} />
        </div>
      ) : (
        <p className="font-normal text-ink-soft">Nothing will be posted.</p>
      )}
      {post.quote && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-ink-soft">
          <span>{post.themed ? "✨ Picked to match your mood" : "No matching quote yet, so this one is random"}</span>
          <button onClick={onAnotherQuote} disabled={anotherDisabled} className="pill">
            🔀 Try another quote
          </button>
        </div>
      )}
    </PreviewItem>
  );
}

// Shows the post text with its links, as they will be on Bluesky.
function PostText({ text, appUrl }: { text: string; appUrl: string }) {
  const links = [
    { label: "ZenQuotes", href: "https://zenquotes.io/" },
    { label: `Get your ${APP_NAME}`, href: appUrl },
  ];
  const out: React.ReactNode[] = [];
  let rest = text;
  for (const { label, href } of links) {
    const at = rest.lastIndexOf(label);
    if (at < 0) continue;
    out.push(rest.slice(0, at));
    out.push(
      <a key={label} href={href} target="_blank" rel="noreferrer" className="font-semibold text-pink-600 underline">
        {label}
      </a>,
    );
    rest = rest.slice(at + label.length);
  }
  out.push(rest);
  return <>{out}</>;
}
