# ArchRepo

ArchRepo signs in with a GitHub App and shows real data from repositories the App can access. The dashboard displays default-branch commit activity, language mix, contributors, and file count. In the workspace, you can analyze a branch to see a source-file import graph and inspect the indexed source preview. Function-level graphs and AI analysis are still in development.

## Run locally

Requires Node.js 22 or newer and npm.

1. Create a GitHub App under **Settings → Developer settings → GitHub Apps**. Use `http://localhost:5173` as the homepage and `http://localhost:5173/auth/github/callback` as the callback URL.
2. Generate a client secret. Copy `.env.example` to `.env.local` and set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Keep `.env.local` out of source control.
3. Set **Permissions & events → Repository permissions → Contents** to **Read-only** and save. GitHub supplies **Metadata: Read-only** for installed repositories.
4. Open **Install App** in the App settings. Install it on the account or organization that owns the repositories. Under **Repository access**, choose **All repositories** or add specific repositories under **Only select repositories**. Private repositories must be included there to appear in ArchRepo.
5. Run `npm install` and `npm run dev`, then open `http://localhost:5173`. Sign in and use **Repositories → Import repository → Refresh**. The picker includes a **Manage access** link for each installation.

If a private repository is missing, open **Manage access** in the picker and check the installation's selected repositories. For organization repositories, an organization owner may need to approve the installation. After a permission change, approve it in GitHub and sign out and back in if access does not update.

`npm run dev` starts Vite and the auth server. If Vite is already running in another terminal, run `npm run dev:server` alongside it. Restarting the auth server clears its in-memory sessions. For deployment, set `APP_ORIGIN` to the public HTTPS origin, register its callback in GitHub, run `npm run build`, and serve with `npm start` behind an HTTPS reverse proxy.

## GitHub App permissions

| Permission | Need it now? | Used for |
| --- | --- | --- |
| Metadata: Read-only | Yes, supplied by GitHub | Installed repository list, languages, contributors, commit statistics, repository details |
| Contents: Read-only | Yes | File tree, source blobs, commit snapshots, and import analysis |
| Pull requests: Read-only | Later, optional | Pull request review and merge trends |
| Issues: Read-only | Later, optional | Issue backlog and activity |
| Actions: Read-only | Later, optional | CI workflow runs and results |
| Checks: Read-only | Later, optional | Check run status and annotations |

The current app needs no write permissions, organization permissions, or private key for its user sign-in and read-only repository API calls. GitHub App user tokens can access only repositories available to both the user and the installation. See [GitHub App installation endpoints](https://docs.github.com/en/rest/apps/installations), [repository statistics](https://docs.github.com/en/rest/metrics/statistics), and [Git trees](https://docs.github.com/en/rest/git/trees).

## Data notes

- GitHub may initially return `202 Accepted` while it computes commit statistics. ArchRepo retries briefly and shows a pending state until data is ready.
- GitHub's repository statistics exclude merge commits. The activity chart and heatmap use the default branch.
- The file tree is limited to GitHub's response and the first 5,000 entries in this preview; a plus sign marks a partial file count.
- Imported repository selections are stored in this browser. GitHub tokens stay on the server, which currently keeps sessions in memory. Durable shared sessions and token refresh are needed for production.

## Repository graph

Open an imported repository's workspace, choose a branch, and select **Analyze**. Progress comes from the server as it resolves the branch, reads GitHub files, and builds the graph. Drag the 3D map to rotate it, use the controls to zoom or pause rotation, and hover a node for a quick source preview. Use **Simple mode** to switch to grouped box nodes; the browser remembers your choice. Click a node or explorer entry to inspect its imports, dependents, and a link to the exact GitHub commit. **Re-analyze** reads the branch again if it has changed.

This first graph is a bounded, read-only file/module slice. It recognizes static local imports in JavaScript and TypeScript, plus straightforward Python module imports. It does not infer functions, classes, runtime calls, framework routes, or AI explanations. Ambiguous and external imports are left unlinked. Analysis reads at most 80 supported source files, 100 KB per file, and 2 MB total; it skips generated directories and common credential filenames. Large or truncated repositories show a partial-graph label. The graph is kept in the open browser session and identified by its Git commit SHA; persistent indexes and deeper parsers are future work.

## Verify

```bash
npm run typecheck
npm run test:auth
npm run test:graph
npm run build
```

The integration tests use fake GitHub responses. Live private-repository access requires an installed App with the repository selected.
