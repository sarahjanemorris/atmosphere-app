import type { Quote } from "@/lib/quotes";

// What the user picked in the status composer, as sent by the browser.
export type StatusChoices = {
  status: string;
  showInName: boolean; // put the emoji in their Bluesky display name
  postStatus: boolean; // post "Hey Bluesky, here's how I'm feeling: …"
  includeQuote: boolean; // post a quote that matches the emoji
  includeLink: boolean; // end the post with a link to the app
  quote: Quote | null; // the quote shown in the preview, if any
};

export function parseChoices(body: unknown): StatusChoices | null {
  const b = (body ?? {}) as Record<string, unknown>;
  if (typeof b.status !== "string" || !b.status) return null;
  const q = b.quote as Record<string, unknown> | null | undefined;
  return {
    status: b.status,
    showInName: b.showInName === true,
    postStatus: b.postStatus === true,
    includeQuote: b.includeQuote === true,
    includeLink: b.includeLink !== false,
    quote:
      q && typeof q.text === "string" && typeof q.author === "string"
        ? { text: q.text, author: q.author }
        : null,
  };
}
