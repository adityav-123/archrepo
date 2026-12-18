# ArchRepo

ArchRepo is a repository exploration preview. GitHub sign in uses a GitHub App. Repository cards, dashboard metrics, and workspace analysis still use sample data.

## Set up GitHub sign in

Requires Node.js 22 or newer and npm.

1. In GitHub, open **Settings → Developer settings → GitHub Apps → New GitHub App**. Set the homepage URL to `http://localhost:5173` and the callback URL to `http://localhost:5173/auth/github/callback`. Webhooks can be disabled for this stage. No repository permissions are needed for account sign in.
2. Generate a **client secret** in the GitHub App settings. Copy `.env.example` to `.env.local` and fill in `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Keep the secret out of source control.
3. Run `npm install`, then `npm run dev`. Open `http://localhost:5173` and choose **Continue with GitHub**. The app redirects to GitHub, then back to the dashboard with your GitHub name and avatar.

The Vite dev server proxies `/auth` and `/api` to the local auth server. `npm run dev` starts both. If port 3001 is already in use, set `AUTH_PORT` in `.env.local` and restart. For deployment, set `APP_ORIGIN` to the public HTTPS origin, register its callback URL in GitHub, run `npm run build`, and serve with `npm start` behind an HTTPS reverse proxy. The auth server listens on loopback by default.

The server keeps sessions in memory and stores the GitHub user token only on the server. Restarting it signs users out. Production use will need shared durable session storage, token refresh, and repository permission handling.

## Verify

```bash
npm run typecheck
npm run test:auth
npm run build
```

The auth test uses a fake GitHub response. A live end-to-end sign in needs your own GitHub App credentials.

## Project layout

- `server/` handles GitHub OAuth, sessions, and serving the production build.
- `src/pages/` contains routed screens.
- `src/contexts/` holds account, sample repository selection, and theme state.
- `src/data/` holds sample repositories, dashboard insights, and the sample file tree.
- `src/styles.css` and `src/Dashboard.css` style the app.

Onboarding and sample repository selections remain in browser storage. GitHub authentication does not depend on those browser flags.
