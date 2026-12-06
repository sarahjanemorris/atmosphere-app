import { NextResponse } from "next/server";

export type SignInError = "missing-handle" | "handle" | "cancelled" | "signin";

// Relative redirect to the home page: keeps the browser on the address it used
// (127.0.0.1 in dev), where the session cookie lives. request.url can say
// "localhost" in dev, so don't build an absolute URL from it.
export function redirectHome(
  error?: SignInError,
  extra: Record<string, string> = {},
): NextResponse {
  const params = new URLSearchParams(error ? { error, ...extra } : {});
  const location = params.size ? `/?${params}` : "/";
  return new NextResponse(null, { status: 303, headers: { Location: location } });
}
