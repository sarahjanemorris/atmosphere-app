// xyz.statusphere.status: the app's own status records.
// app.bsky.actor.profile: optional, to add the status emoji to the Bluesky
// display name (see lib/profile.ts).
// app.bsky.feed.post?action=create: optional, to post status changes to
// Bluesky (see lib/post.ts). Create only: the app can't edit or delete posts.
export const SCOPE = [
  "atproto",
  "repo:xyz.statusphere.status",
  "repo:app.bsky.actor.profile",
  "repo:app.bsky.feed.post?action=create",
].join(" ");
