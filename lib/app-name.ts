// The app's name, shown in the title, the browser tab, the preview and on the
// Bluesky sign-in screen. Change it here to rename the app.
export const APP_NAME = "Atmoji";

// Where people can try the app, used in post links, the share button and link
// previews. Defaults to the live app, so posts made while testing locally
// still link somewhere that works.
export const APP_URL = (
  process.env.PUBLIC_URL ?? "https://atmosphere-app-production.up.railway.app"
).replace(/\/$/, "");

export const APP_TAGLINE = "Share how you're feeling on Bluesky with an emoji, and a quote to match.";
