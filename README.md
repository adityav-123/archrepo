# ArchRepo

ArchRepo is a repository exploration preview. GitHub sign in and repository import use a GitHub App. Dashboard charts and relationship analysis still use sample or placeholder data.

## Set up GitHub sign in

Requires Node.js 22 or newer and npm.

1. In GitHub, open **Settings → Developer settings → GitHub Apps → New GitHub App**. Set the homepage URL to `http://localhost:5173` and the callback URL to `http://localhost:5173/auth/github/callback`. Webhooks can be disabled for this stage. No repository permissions are needed for account sign in.
2. Generate a **client secret** in the GitHub App settings. Copy `.env.example` to `.env.local` and fill in `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Keep the secret out of source control.
3. Run `npm install`, then `npm run dev`. Open `http://localhost:5173` and choose **Continue with GitHub**. The app redirects to GitHub, then back to the dashboard with your GitHub name and avatar.

The Vite dev server proxies `/auth` and `/api` to the local auth server. `npm run dev` starts both. If port 3001 is already in use, set `AUTH_PORT` in `.env.local` and restart. For deployment, set `APP_ORIGIN` to the public HTTPS origin, register its callback URL in GitHub, run `npm run build`, and serve with `npm start` behind an HTTPS reverse proxy. The auth server listens on loopback by default.

The server keeps sessions in memory and stores the GitHub user token only on the server. Restarting it signs users out. Production use will need shared durable session storage and token refresh.

## Import repositories

1. In your GitHub App settings, open **Permissions & events** and set **Repository permissions → Contents** to **Read-only**. Metadata read access is also required for the repository list. Save the change and approve updated permissions on any existing installations.
2. Open **Install App** in the GitHub App settings. Choose your account or organization, then choose **All repositories** or **Only select repositories**. You can start with one repository.
3. Return to ArchRepo. Open **Repositories → Import repository** and click **Refresh**. Import a GitHub repository, then open its workspace to see the actual file tree. Sample projects remain available separately.

The dashboard charts still show labeled sample metrics. Imported repository files appear in the workspace explorer; file contents and architecture analysis are not connected yet. If GitHub returns no repositories, check the app installation and selected repositories. A private repository's file tree requires Contents: Read-only permission.

## Verify

```bash
npm run typecheck
npm run test:auth
npm run build
```

The integration test uses fake GitHub responses. Live sign in and imports need your own GitHub App credentials and installation.

## Project layout

- `server/` handles GitHub OAuth, repository API calls, sessions, and serving the production build.
- `src/pages/` contains routed screens.
- `src/contexts/` holds account, imported repository selection, and theme state.
- `src/data/` holds sample repositories, dashboard insights, and the sample file tree.
- `src/styles.css` and `src/Dashboard.css` style the app.

Onboarding and repository selections remain in browser storage. GitHub authentication and API permissions do not depend on those browser flags.
