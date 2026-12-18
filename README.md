# ArchRepo frontend prototype

A React frontend foundation for exploring the look and navigation of ArchRepo. Everything currently runs in the browser with sample data. GitHub sign in, repository connection, real analysis, architecture visualization, and AI are placeholders. The dashboard charts and heatmap show labeled sample metrics only.

## Run locally

Requires Node.js 22 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To verify the project:

```bash
npm run typecheck
npm run build
```

## Project layout

- `src/pages/` contains the seven routed screens.
- `src/components/` contains reusable UI, app layout, repository, and workspace pieces.
- `src/contexts/` holds isolated mock authentication, repository selection, and theme state.
- `src/data/` holds sample repositories, dashboard insights, and the sample file tree.
- `src/styles.css` defines app theme tokens; `src/Dashboard.css` styles the dashboard.

The demo sign in, onboarding state, selected repositories, appearance, and sidebar width are stored in `localStorage` so they survive refreshes. Signing out clears the mock session, while onboarding and repository choices remain in this browser. To reset the demo completely, clear this site's browser storage.

## Scope

The prototype includes all planned routes, mock sign in, onboarding, repository search and filters, a local connection modal, a sample analytics dashboard, a collapsible sidebar, a sample workspace with an expandable file tree, Inspector and AI tabs, and a dark/light switch. Real OAuth, repository APIs, parsing, architecture graphs, model providers, and backend services are reserved for later phases.
