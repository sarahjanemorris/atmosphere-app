import type { OAuthSession } from "@atproto/oauth-client-node";
import { getDb } from "@/lib/db";

// Adds the user's status emoji to the end of their Bluesky display name, e.g.
// "Sarah Morris" -> "Sarah Morris 🔥", replacing the emoji the app added last.

const PROFILE_SCOPE = "repo:app.bsky.actor.profile";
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
  const { scope } = await session.getTokenInfo();
  return scope.split(" ").includes(PROFILE_SCOPE);
}

function graphemes(text: string): string[] {
  return Array.from(new Intl.Segmenter().segment(text), (s) => s.segment);
}

// The name without the emoji the app added last time.
export function baseName(name: string, lastEmoji: string | null): string {
  if (lastEmoji && name.endsWith(lastEmoji)) {
    return name.slice(0, -lastEmoji.length).trimEnd();
  }
  return name.trimEnd();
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

// Rewrites the display name to show `emoji` (or no emoji, when null).
async function writeName(
  session: OAuthSession,
  did: string,
  lastEmoji: string | null,
  emoji: string | null,
): Promise<ProfileResult> {
  const params = new URLSearchParams({
    repo: did,
    collection: "app.bsky.actor.profile",
    rkey: "self",
  });
  const current = await xrpc(session, `com.atproto.repo.getRecord?${params}`);
  const record = current.ok ? current.body.value : null;
  const name: string = typeof record?.displayName === "string" ? record.displayName : "";
  const base = baseName(name, lastEmoji);
  if (!base) return { ok: false, reason: "no-display-name" };

  const displayName = nameWithStatus(base, emoji);
  if (displayName !== name) {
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
        record: { ...record, displayName },
        swapRecord: current.body.cid,
      }),
    });
    if (!put.ok) {
      console.warn(`Updating profile of ${did} failed:`, put.status, put.body);
      return { ok: false, reason: put.status === 403 ? "no-permission" : "failed" };
    }
  }
  return { ok: true, displayName };
}

// Call after the user sets a status. Does nothing unless they turned it on.
export async function syncStatusToProfile(
  session: OAuthSession,
  did: string,
  emoji: string,
): Promise<ProfileResult | null> {
  const sync = await getProfileSync(did);
  if (!sync.enabled) return null;
  if (!(await hasProfilePermission(session))) return { ok: false, reason: "no-permission" };
  const result = await writeName(session, did, sync.emoji, emoji);
  if (result.ok) await saveProfileSync(did, true, emoji);
  return result;
}

// Turns the feature on (showing `currentEmoji` right away) or off (removing
// the emoji from the name).
export async function setProfileSync(
  session: OAuthSession,
  did: string,
  enabled: boolean,
  currentEmoji: string | null,
): Promise<ProfileResult> {
  if (!(await hasProfilePermission(session))) return { ok: false, reason: "no-permission" };
  const sync = await getProfileSync(did);
  const emoji = enabled ? currentEmoji : null;
  const result = await writeName(session, did, sync.emoji, emoji);
  if (result.ok) await saveProfileSync(did, enabled, emoji);
  return result;
}
