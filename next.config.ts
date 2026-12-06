import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The app is opened at 127.0.0.1 in development (needed for OAuth sign-in),
  // so let the dev server serve its scripts there.
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
