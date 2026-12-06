import { NextResponse } from "next/server";
import { getOAuthClient } from "@/lib/auth/client";

// Published client metadata. Only used when PUBLIC_URL is set.
export async function GET() {
  const client = await getOAuthClient();
  return NextResponse.json(client.clientMetadata);
}
