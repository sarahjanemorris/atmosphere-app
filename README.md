# Sky Mood

Share how you're feeling on Bluesky with an emoji, and a quote to match. Sign
in with a Bluesky (or other AT Protocol) account, pick an emoji, and choose
whether to show it in your Bluesky name, post a status update, and add a quote
that fits the mood (quotes from [ZenQuotes](https://zenquotes.io/)). A preview
shows exactly what will change before anything is posted.

Built by starting from the
[Statusphere tutorial](https://atproto.com/guides/statusphere-tutorial). The
status is saved to your own account as an `xyz.statusphere.status` record, and
the app collects everyone's statuses through
[Tap](https://github.com/bluesky-social/indigo/tree/main/cmd/tap).

Live: https://atmosphere-app-production.up.railway.app

## Running locally

You need Node.js 22, pnpm and Go. The app and Tap each run in their own
terminal.

**Terminal 1, the app:**

```bash
pnpm install
pnpm dev
```

**Terminal 2, Tap** (install once, then run):

```bash
go install github.com/bluesky-social/indigo/cmd/tap@latest
~/go/bin/tap run --webhook-url=http://localhost:3000/api/webhook --collection-filters=xyz.statusphere.status
```

Then open http://127.0.0.1:3000 and sign in. Use `127.0.0.1`, not
`localhost`: the sign-in redirect returns to `127.0.0.1`, and the session cookie
only works on the address it was set on. Signing in also tells Tap to follow your
account, so your statuses show up in the app.

Locally the app is an OAuth "loopback" client and needs no configuration. The
variables in `.env.example` are for a deployed site.

After changing anything in `lexicons/`, regenerate the TypeScript with
`pnpm lex:build`.

## Deploying to Railway

The app and Tap run as two Railway services from this repo, each with a
volume for its SQLite database.

1. **App service.** In Railway, create a project from this GitHub repo. It
   builds the root `Dockerfile`.
   - Add a volume mounted at `/data`.
   - Under Networking, generate a public domain on port `3000`.
   - Set variables:
     - `PORT` = `3000`
     - `PUBLIC_URL` = `https://<your-app-domain>`
     - `COOKIE_SECRET` = output of `openssl rand -base64 32`
     - `TAP_ADMIN_PASSWORD` = output of `openssl rand -base64 24`
     - `TAP_URL` = `http://tap.railway.internal:2480`
2. **Tap service.** Add a second service from the same repo and name it `tap`
   (the name sets its private address).
   - Add a volume mounted at `/data`.
   - No public domain.
   - Set variables:
     - `RAILWAY_DOCKERFILE_PATH` = `tap/Dockerfile`
     - `TAP_ADMIN_PASSWORD` = the same value as the app's
     - `TAP_WEBHOOK_URL` = `https://<your-app-domain>/api/webhook`

Sign in on the deployed site and the app asks Tap to follow your account.
