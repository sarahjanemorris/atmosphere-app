import type { OAuthSession } from "@atproto/oauth-client-node";
import { getDb } from "@/lib/db";
import { canWrite } from "@/lib/permissions";
import { EMOJIS } from "@/lib/emojis";

// Adds the user's status emoji to the end of their Bluesky display name, e.g.
// "Sarah Morris" -> "Sarah Morris 🔥", replacing the emoji the app added last.

const MAX_NAME_GRAPHEMES = 64;

export type ProfileResult =
  | { ok: true; displayName: string }
  | { ok: false; reason: "no-permission" | "no-display-name" | "failed" };

export async function getProfileSync(did: string) {
  const row = await getDb()
    .selectFrom("profile_sync")
    .selectAll()
    .where("did", "=", did)
    .executeTakeFirst();
  return { enabled: row?.enabled === 1, emoji: row?.emoji ?? null };
}

async function saveProfileSync(did: string, enabled: boolean, emoji: string | null) {
  const values = { did, enabled: enabled ? (1 as const) : (0 as const), emoji };
  await getDb()
    .insertInto("profile_sync")
    .values(values)
    .onConflict((oc) => oc.column("did").doUpdateSet({ enabled: values.enabled, emoji }))
    .execute();
}

export async function hasProfilePermission(session: OAuthSession): Promise<boolean> {
  return canWrite(session, "app.bsky.actor.profile", "update");
}

function graphemes(text: string): string[] {
  return Array.from(new Intl.Segmenter().segment(text), (s) => s.segment);
}

// Emoji the app may have added, ignoring the invisible "show as emoji"
// character (U+FE0F) that some apps add after an emoji.
const plain = (s: string) => s.replace(/\uFE0F/g, "");
const STATUS_EMOJIS = new Set(EMOJIS.map(plain));

// The name without the status emoji at its end: the one this app added last
// time, plus any of the status emojis left there, e.g. by a copy of the app
// with its own database (running locally and on Railway), or by an older
// bug. "Sarah Morris 🔥 😴" becomes "Sarah Morris".
export function baseName(name: string, lastEmoji: string | null): string {
  const parts = graphemes(name.trimEnd());
  while (parts.length > 1) {
    const last = plain(parts[parts.length - 1]);
    if (!STATUS_EMOJIS.has(last) && last !== plain(lastEmoji ?? "")) break;
    parts.pop();
    while (parts.length && /^\s+$/.test(parts[parts.length - 1])) parts.pop();
  }
  return parts.join("").trimEnd();
}

export function nameWithStatus(base: string, emoji: string | null): string {
  if (!emoji) return base;
  // Leave room for " " + emoji within Bluesky's 64-character limit.
  const kept = graphemes(base).slice(0, MAX_NAME_GRAPHEMES - 2).join("").trimEnd();
  return `${kept} ${emoji}`;
}

async function xrpc(session: OAuthSession, method: string, init?: RequestInit) {
  const res = await session.fetchHandler(`/xrpc/${method}`, init);
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

export type NamePlan =
  | { ok: true; current: string; next: string; record: Record<string, unknown>; cid?: string }
  | { ok: false; reason: "no-permission" | "no-display-name" | "failed" };

// Works out what the display name becomes: with `emoji` when `show` is on,
// without any status emoji at the end when it's off. Null when there's
// nothing to change.
export async function planName(
  session: OAuthSession,
  did: string,
  show: boolean,
  emoji: string,
): Promise<NamePlan | null> {
  const sync = await getProfileSync(did);
  if (!(await hasProfilePermission(session))) {
    // Without permission there's nothing to do when the emoji isn't wanted.
    return show || sync.emoji ? { ok: false, reason: "no-permission" } : null;
  }

  const params = new URLSearchParams({
    repo: did,
    collection: "app.bsky.actor.profile",
    rkey: "self",
  });
  const current = await xrpc(session, `com.atproto.repo.getRecord?${params}`);
  if (!current.ok && current.status !== 400) return { ok: false, reason: "failed" };
  const record = current.ok ? current.body.value : {};
  const name: string = typeof record?.displayName === "string" ? record.displayName : "";
  const base = baseName(name, sync.emoji);
  if (!base) return show ? { ok: false, reason: "no-display-name" } : null;
  if (!show && base === name) return null; // no status emoji to remove

  return {
    ok: true,
    current: name,
    next: nameWithStatus(base, show ? emoji : null),
    record,
    cid: current.body.cid,
  };
}

// Applies planName's result and remembers the choice for next time.
export async function updateName(
  session: OAuthSession,
  did: string,
  show: boolean,
  emoji: string,
): Promise<ProfileResult | null> {
  const plan = await planName(session, did, show, emoji);
  if (!plan) {
    await saveProfileSync(did, show, null);
    return null;
  }
  if (!plan.ok) return plan;

  if (plan.next !== plan.current) {
    // Keep every other profile field (avatar, banner, bio) as it is.
    // swapRecord makes the write fail rather than overwrite a profile edited
    // in the meantime.
    const put = await xrpc(session, "com.atproto.repo.putRecord", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        repo: did,
        collection: "app.bsky.actor.profile",
        rkey: "self",
        record: { ...plan.record, displayName: plan.next },
        swapRecord: plan.cid,
      }),
    });
    if (!put.ok) {
      console.warn(`Updating profile of ${did} failed:`, put.status, put.body);
      return { ok: false, reason: put.status === 403 ? "no-permission" : "failed" };
    }
  }
  await saveProfileSync(did, show, show ? emoji : null);
  return { ok: true, displayName: plan.next };
}
