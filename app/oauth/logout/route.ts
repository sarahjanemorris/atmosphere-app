import { getOAuthClient } from "@/lib/auth/client";
import { redirectHome } from "@/lib/auth/redirect";
import { clearSession, getSession } from "@/lib/auth/session";

export async function POST() {
  const session = await getSession();
  if (session) {
    const client = await getOAuthClient();
    await client.revoke(session.did).catch(() => {});
  }
  await clearSession();
  return redirectHome();
}
