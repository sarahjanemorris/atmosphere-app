# atmosphere-app
Building out a social app on Atmosphere 

## Running locally

```bash
pnpm install
pnpm dev
```

Then open http://127.0.0.1:3000 (use `127.0.0.1`, not `localhost`, so the
sign-in redirect lands on the same site as your cookie) and sign in with your
Bluesky or other AT Protocol handle.

Locally the app runs as an OAuth "loopback" client, so it needs no setup. For a
deployed site, set the variables in `.env.example`: `PUBLIC_URL` and
`COOKIE_SECRET`.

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
