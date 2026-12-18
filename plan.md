# Project: ArchRepo — Frontend Foundation (Phase 1)

## 1. Project Overview

ArchRepo is an open-source, AI-powered codebase intelligence and developer onboarding platform.

The long-term goal is to help developers, especially those joining an unfamiliar company or open-source project, understand complex repositories through an interactive visual interface.

Users will eventually be able to sign in with GitHub, connect their personal or organization repositories, and explore the entire architecture of a project.

ArchRepo will analyze repository structure, files, modules, functions, classes, API endpoints, database models, dependencies, and relationships between components.

The core feature planned for later development is an interactive, neural-network-inspired graph visualization where each node represents a component of the codebase. Developers will be able to click nodes, inspect their relationships, understand their purpose, navigate source code, and ask an AI agent questions about the architecture.

Future capabilities will include:

- GitHub OAuth and repository synchronization.
- Automatic codebase parsing and indexing.
- Interactive dependency and architecture graphs.
- AI-powered codebase investigation and explanations.
- Source-linked component documentation.
- Guided onboarding for developers joining new projects.
- Code change-impact analysis.
- Git history and architecture evolution.
- Repository health and architecture evaluation.
- Organization workspaces and team collaboration.

The platform should eventually support local and self-hosted deployment.

**IMPORTANT: These are long-term goals, NOT features to implement during this phase.**

---

## 2. Current Objective

For now, I only want to build the **basic React frontend foundation**.

I want to explore how the application should look, feel, and navigate before implementing the actual functionality.

Think of this as a frontend wireframe or application shell with basic styling.

Do not build the actual AI features, GitHub integrations, code parsing, graph visualization, or backend.

I will personally customize the UI later, so prioritize clean structure, simplicity, and easy modification over elaborate designs.

## 3. Technology Stack

Set up the project using:

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Lucide React for icons

Use npm as the package manager.

Use current stable versions and their recommended configuration.

Do not use Next.js, component libraries, authentication platforms, backend services, databases, state management libraries, or unnecessary dependencies.

Use reusable React components and functional components with hooks.

## 4. Design Direction

ArchRepo should feel like a modern developer tool rather than a traditional corporate SaaS dashboard.

Visual direction:

- Minimal and clean.
- Dark mode by default.
- Neutral charcoal and near-black backgrounds.
- Subtle gray borders.
- Restrained accent colors.
- Simple typography.
- Spacious but efficient layouts.
- Developer-focused aesthetic.
- Smooth, subtle hover transitions.
- Clear visual hierarchy.

The interface should eventually accommodate large interactive graphs, code viewers, and AI conversations.

However, do not implement these features yet.

Avoid excessive gradients, glassmorphism, glowing effects, animated backgrounds, elaborate illustrations, or decorative elements.

Keep the visual style basic because I intend to modify the design myself.

Use CSS variables or centralized Tailwind theme tokens for colors, spacing, and typography so changing the overall visual direction later is straightforward.

Ensure the pages work on desktop and smaller screens.

---

## 5. Pages to Implement

### Page 1: Landing Page (`/`)

Create a simple product landing page introducing ArchRepo.

Include:

- Navigation bar with ArchRepo branding.
- Navigation links for Features, How It Works, and GitHub.
- Sign In and Get Started buttons.
- Hero section with product name and short description.
- Placeholder area for a future product preview.
- A simple features section.
- A three-step How It Works section.
- Minimal footer.

Suggested hero text:

**ArchRepo**

"Understand your codebase. See how everything connects."

Supporting description:

"An open-source AI-powered platform for exploring codebases, understanding architecture, and helping developers get up to speed with unfamiliar projects."

Get Started should lead to the sign-in page.

Do not create elaborate marketing animations or illustrations.

### Page 2: Sign In (`/login`)

Create a minimal authentication screen.

Include:

- ArchRepo logo/name.
- Welcome message.
- "Continue with GitHub" button.
- Short explanation of why GitHub access will eventually be needed.
- Link back to the landing page.

For now, GitHub authentication should be mocked.

Clicking Continue with GitHub should simulate successful login and navigate to the dashboard.

Do not integrate actual OAuth.

Use a simple mock authentication context or state.

The fake authenticated state should persist across refreshes using localStorage, clearly isolated so it can be replaced with real authentication later.

### Page 3: Onboarding (`/onboarding`)

Create a basic onboarding experience for first-time users.

Use a three-step flow:

**Step 1: Welcome**

- Brief introduction to ArchRepo.
- Explain that users can eventually connect repositories and explore their architecture.
- Continue button.

**Step 2: Connect GitHub**

- Placeholder GitHub connection card.
- Explain repository access.
- "Connect GitHub" mock button.
- No real API calls.

**Step 3: Choose Repository**

- Display a few mock repositories.
- Show repository name, description, visibility, and primary language.
- Allow the user to select one repository.
- Continue to the dashboard or repository workspace.

Include Back and Continue navigation, with a simple step indicator.

The onboarding should be functional using local mock data.

### Page 4: Dashboard (`/dashboard`)

Create the main dashboard after login.

Use a reusable application layout with a sidebar and top navigation.

**Sidebar:**

- ArchRepo logo.
- Dashboard.
- Repositories.
- Workspaces.
- Settings.
- User profile area.
- Log Out.

**Dashboard content:**

- Welcome heading.
- "Connect Repository" button.
- Search input.
- Recent repositories section.
- Repository cards showing:
  - Repository name.
  - Description.
  - Language.
  - Public/private status.
  - Last analyzed placeholder.
  - Open Repository button.
- Simple empty state for users with no repositories.

Use mock repository data.

Avoid analytics charts or made-up statistics.

### Page 5: Repositories (`/repositories`)

Create a page for managing connected repositories.

Include:

- Page heading.
- Search and filtering UI.
- Repository list or grid.
- Connect Repository button.
- Mock connect-repository modal.
- Repository selection functionality.
- Open Repository navigation.

All interactions should work locally using mock data.

### Page 6: Repository Workspace (`/workspace/:repoId`)

This will eventually become the most important screen in ArchRepo.

For now, build only the layout.

Use a three-panel arrangement:

**Left Panel — Repository Explorer**

- Repository name.
- File and folder tree using mock data.
- Search input.
- Expandable and collapsible folders.

**Center Panel — Visualization Workspace**

- Large empty workspace.
- Neutral placeholder text such as "Architecture visualization will appear here."
- Basic toolbar placeholder with controls for future graph navigation.

Do not implement any graph or node system.

Do not install React Flow, Sigma.js, D3, Three.js, or any visualization library yet.

**Right Panel — Inspector / AI**

- Tabs for Inspector and AI Assistant.
- Inspector should display placeholder information when a mock file is selected.
- AI Assistant should have a static chat layout with a message input.
- The input can accept text locally, but should not call an AI API.
- Clearly indicate that AI functionality is not yet connected.

The three-panel layout should be easy to resize or restructure later. Resizable panels are not required for this phase.

### Page 7: Settings (`/settings`)

Create a simple settings page containing:

- Profile.
- Appearance.
- GitHub Connection.
- AI Model Configuration.
- General Preferences.

These can be basic tabs or sections.

Appearance should support a functional dark/light mode switch.

AI Model Configuration should contain disabled or clearly labeled future placeholders for local and cloud model providers.

Do not implement actual model connections.

---

## 6. Component Structure

Organize the code so that I can easily modify individual sections later.

Suggested structure:

```text
src/
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx
│   │   ├── Sidebar.tsx
│   │   └── Topbar.tsx
│   ├── common/
│   │   ├── Button.tsx
│   │   ├── Modal.tsx
│   │   ├── EmptyState.tsx
│   │   └── PageHeader.tsx
│   ├── repository/
│   │   ├── RepositoryCard.tsx
│   │   ├── RepositoryList.tsx
│   │   └── FileTree.tsx
│   └── workspace/
│       ├── WorkspaceLayout.tsx
│       ├── WorkspaceToolbar.tsx
│       └── InspectorPanel.tsx
├── pages/
│   ├── Landing.tsx
│   ├── Login.tsx
│   ├── Onboarding.tsx
│   ├── Dashboard.tsx
│   ├── Repositories.tsx
│   ├── Workspace.tsx
│   └── Settings.tsx
├── data/
│   └── mockData.ts
├── contexts/
│   ├── AuthContext.tsx
│   └── ThemeContext.tsx
├── hooks/
├── types/
├── styles/
├── App.tsx
└── main.tsx
```

You may adjust this structure if there is a simpler and cleaner approach.

Avoid overengineering or creating unnecessary abstractions.

## 7. Functional Requirements

Although this is only a UI prototype, the following interactions should work:

- React Router navigation.
- Mock sign-in and sign-out.
- First-time onboarding flow.
- Repository selection.
- Opening repository workspaces.
- Expandable file explorer.
- Switching between Inspector and AI tabs.
- Opening and closing the connect-repository modal.
- Dark/light mode switching.
- Basic responsive navigation.

Use local state and mock data.

No backend or external APIs are required.

Do not leave navigation buttons nonfunctional.

If an action represents a future feature, clearly mark it as a placeholder rather than pretending it works.

## 8. Things NOT to Implement

This section is important.

Do NOT implement:

- Actual GitHub authentication.
- GitHub API integrations.
- Backend servers.
- Databases.
- LLM or AI integrations.
- RAG pipelines.
- Code parsing.
- Repository indexing.
- Neural network visualizations.
- Dependency graph rendering.
- Complex animations.
- Billing or subscription features.
- Organization permissions.
- Production authentication logic.
- Unnecessary UI frameworks or libraries.

This phase is strictly a React frontend prototype.

## 9. Code Quality

Please ensure:

- All components use TypeScript.
- No unnecessary `any` types.
- Components are readable and reusable.
- Routes are organized cleanly.
- Mock data is separated from UI components.
- No giant monolithic components.
- No unused imports or dead code.
- No unnecessary dependencies.
- Consistent naming conventions.
- Basic accessibility for buttons, inputs, dialogs, and navigation.
- The project compiles without TypeScript errors.
- The app runs using `npm run dev`.

## 10. Final Deliverables

When finished:

1. Provide the complete working React + Vite project.
2. Ensure all pages are connected through routing.
3. Ensure the mocked onboarding and dashboard flow works.
4. Use a minimal, dark-first visual design.
5. Add a concise README explaining how to install and run the frontend.
6. Explain the folder structure briefly.
7. List what was implemented and what remains for future phases.
8. Run the available build and type-check commands and fix any errors.

Do not begin implementing future ArchRepo functionality.

**The priority is a clean, functional, easy-to-edit frontend foundation that I can customize myself.**
