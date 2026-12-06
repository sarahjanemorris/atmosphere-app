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
