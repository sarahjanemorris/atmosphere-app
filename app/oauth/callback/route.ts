import { NextRequest } from "next/server";
import { getOAuthClient } from "@/lib/auth/client";
import { redirectHome } from "@/lib/auth/redirect";
import { setSession } from "@/lib/auth/session";
import { getTap } from "@/lib/tap";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  // The user pressed cancel on their sign-in page.
  if (params.get("error") === "access_denied") {
    return redirectHome("cancelled");
  }

  let did: string;
  try {
    const client = await getOAuthClient();
    const { session } = await client.callback(params);
    did = session.did;
  } catch (err) {
    console.warn("Sign-in callback failed:", err);
    return redirectHome("signin");
  }
  await setSession(did);

  // Ask Tap to follow this account so its statuses reach the webhook. Adding
  // an account Tap already follows is harmless. If Tap is down, still sign in.
  try {
    await getTap().addRepos([did]);
  } catch (err) {
    console.warn(`Could not ask Tap to follow ${did}:`, err);
  }
  return redirectHome();
}
