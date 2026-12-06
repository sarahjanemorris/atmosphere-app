import { NextRequest, NextResponse } from "next/server";
import { getOAuthClient } from "@/lib/auth/client";
import { SCOPE } from "@/src/auth/scope";

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const handle = form.get("handle");
  if (typeof handle !== "string" || !handle.trim()) {
    return NextResponse.json({ error: "Handle is required" }, { status: 400 });
  }

  const client = await getOAuthClient();
  const url = await client.authorize(handle.trim(), { scope: SCOPE });
  return NextResponse.redirect(url, { status: 303 });
}
