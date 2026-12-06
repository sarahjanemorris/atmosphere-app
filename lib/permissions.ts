import { ScopePermissions } from "@atproto/oauth-scopes";
import type { OAuthSession } from "@atproto/oauth-client-node";

type RepoAction = "create" | "update" | "delete";

// Whether the user granted this app permission for the given write. Users who
// signed in before a permission was added to SCOPE won't have it until they
// sign in again.
export async function canWrite(
  session: OAuthSession,
  collection: string,
  action: RepoAction,
): Promise<boolean> {
  const { scope } = await session.getTokenInfo();
  return new ScopePermissions(scope).allowsRepo({ collection, action });
}
