import { Tap } from "@atproto/tap";

const TAP_URL = process.env.TAP_URL || "http://localhost:2480";

let _tap: Tap | null = null;

export const getTap = (): Tap => {
  if (!_tap) {
    // Tap requires this password on every request once it is set.
    _tap = new Tap(TAP_URL, { adminPassword: process.env.TAP_ADMIN_PASSWORD });
  }
  return _tap;
};
