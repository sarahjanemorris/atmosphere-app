import {
  NodeOAuthClient,
  requestLocalLock,
  buildAtprotoLoopbackClientMetadata,
  type NodeSavedSession,
  type NodeSavedSessionStore,
  type NodeSavedState,
  type NodeSavedStateStore,
  type OAuthClientMetadataInput,
} from "@atproto/oauth-client-node";
import { getDb } from "@/lib/db";
import { SCOPE } from "@/src/auth/scope";
import { APP_NAME } from "@/lib/app-name";

export const CALLBACK_PATH = "/oauth/callback";

// Without PUBLIC_URL the app runs as a local "loopback" client, which needs no
// published metadata. Open it at http://127.0.0.1:3000, not localhost.
function clientMetadata(): OAuthClientMetadataInput {
  const publicUrl = process.env.PUBLIC_URL?.replace(/\/$/, "");
  if (!publicUrl) {
    const port = process.env.PORT ?? "3000";
    return buildAtprotoLoopbackClientMetadata({
      scope: SCOPE,
      redirect_uris: [`http://127.0.0.1:${port}${CALLBACK_PATH}`],
    });
  }
  return {
    client_id: `${publicUrl}/oauth-client-metadata.json`,
    client_name: APP_NAME,
    client_uri: publicUrl,
    redirect_uris: [`${publicUrl}${CALLBACK_PATH}`],
    scope: SCOPE,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    application_type: "web",
    token_endpoint_auth_method: "none",
    dpop_bound_access_tokens: true,
  };
}

async function createClient(): Promise<NodeOAuthClient> {
  const db = getDb();

  const stateStore: NodeSavedStateStore = {
    async get(key) {
      const row = await db
        .selectFrom("auth_state")
        .select("state")
        .where("key", "=", key)
        .executeTakeFirst();
      return row ? (JSON.parse(row.state) as NodeSavedState) : undefined;
    },
    async set(key, value) {
      const state = JSON.stringify(value);
      await db
        .insertInto("auth_state")
        .values({ key, state })
        .onConflict((oc) => oc.column("key").doUpdateSet({ state }))
        .execute();
    },
    async del(key) {
      await db.deleteFrom("auth_state").where("key", "=", key).execute();
    },
  };

  const sessionStore: NodeSavedSessionStore = {
    async get(key) {
      const row = await db
        .selectFrom("auth_session")
        .select("session")
        .where("key", "=", key)
        .executeTakeFirst();
      return row ? (JSON.parse(row.session) as NodeSavedSession) : undefined;
    },
    async set(key, value) {
      const session = JSON.stringify(value);
      await db
        .insertInto("auth_session")
        .values({ key, session })
        .onConflict((oc) => oc.column("key").doUpdateSet({ session }))
        .execute();
    },
    async del(key) {
      await db.deleteFrom("auth_session").where("key", "=", key).execute();
    },
  };

  return new NodeOAuthClient({
    clientMetadata: clientMetadata(),
    stateStore,
    sessionStore,
    // Fine for one server process; use a shared lock if you run several.
    requestLock: requestLocalLock,
  });
}

const globalForClient = globalThis as unknown as {
  oauthClientPromise?: Promise<NodeOAuthClient>;
};

export function getOAuthClient(): Promise<NodeOAuthClient> {
  globalForClient.oauthClientPromise ??= createClient();
  return globalForClient.oauthClientPromise;
}
