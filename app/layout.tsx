import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { APP_NAME, APP_TAGLINE, APP_URL } from "@/lib/app-name";

// Title, description and image shown when someone shares the app's link on
// Bluesky or elsewhere. The image is app/opengraph-image.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: APP_NAME,
  description: APP_TAGLINE,
  openGraph: {
    title: `${APP_NAME}: your mood, in the sky`,
    description: APP_TAGLINE,
    url: APP_URL,
    siteName: APP_NAME,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME}: your mood, in the sky`,
    description: APP_TAGLINE,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Rubik+Bubbles&display=swap"
        />
      </head>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
