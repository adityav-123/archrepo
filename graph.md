# ARCHREPO — CODE INTELLIGENCE, KNOWLEDGE GRAPH & LLM ENGINE

## PROJECT CONTEXT

You are working on an existing application called **ArchRepo**.

ArchRepo is an open-source, AI-powered codebase intelligence and developer onboarding platform.

Its purpose is to help software developers, new employees, engineering teams, and technical leads understand complex and unfamiliar repositories through an interactive, AI-assisted architecture visualization.

The long-term vision is to create something resembling a digital twin of a software project: a structured, explorable representation of its source code, architecture, dependencies, execution flows, history, and technical knowledge.

Users should eventually be able to connect their GitHub organizations, explore authorized repositories, inspect individual components, investigate architectural decisions, trace execution paths, and understand the potential consequences of modifying code.

### CURRENT STATE

The project already has:

- An existing React frontend.
- Application pages and navigation.
- A repository workspace interface.
- GitHub App authentication/integration that has already been started or implemented.
- Existing application architecture and styling.

**IMPORTANT: Inspect the actual repository before making changes. Do not assume any specific backend, database, framework version, or authentication implementation already exists.**

Preserve all existing working functionality, particularly GitHub authentication.

Do not rebuild the frontend from scratch.

Do not replace existing components unnecessarily.

Extend the current codebase using its established patterns wherever appropriate.

---

# 1. PRIMARY OBJECTIVE

Implement the first real version of ArchRepo's:

1. GitHub repository ingestion system.
2. Source-code parsing and indexing engine.
3. Multi-layered codebase knowledge graph.
4. Interactive graph visualization.
5. LLM-powered component explanation system.
6. Graph-aware AI investigation agent.
7. Evidence-backed architecture exploration.

The final experience should allow a developer to:

1. Sign in using the existing GitHub integration.
2. Select an authorized repository.
3. Trigger repository analysis.
4. Watch the indexing progress.
5. Open an interactive architecture graph.
6. Explore files, modules, classes, functions, and their relationships.
7. Select a node and inspect its code and dependencies.
8. Ask an LLM to explain the selected component.
9. Ask questions about the overall repository.
10. Watch the graph highlight relevant components during an AI investigation.

This must be an actual working implementation, not a collection of mock interfaces.

However, implement it incrementally, prioritizing accuracy and a reliable end-to-end vertical slice over an enormous amount of unfinished functionality.

---

# 2. IMPLEMENTATION APPROACH

Before implementing anything:

1. Inspect the existing repository structure.
2. Identify the current React application architecture.
3. Inspect existing GitHub authentication and API integration.
4. Identify the application's current backend and database, if any.
5. Review existing routes, components, types, and state management.
6. Identify reusable UI components.
7. Check package versions and configuration.
8. Create a concise implementation plan.

Do not overwrite or disrupt working functionality.

Do not introduce duplicate authentication systems, unnecessary frameworks, or redundant infrastructure.

Use the simplest technically sound approach compatible with the existing application.

### Preferred Technologies

Where the project has no existing equivalent, prefer:

**Frontend**
- React + TypeScript
- Existing styling system
- Sigma.js
- Graphology
- WebSockets or Server-Sent Events
- Lucide React

**Backend**
- Python
- FastAPI
- Pydantic
- Tree-sitter
- Python AST
- NetworkX
- PostgreSQL or SQLite for development

**LLM**
- OpenAI-compatible API interface
- Ollama support for local inference
- Structured JSON outputs
- Tool/function calling
- Local embedding model
- Hybrid code retrieval

Do not introduce Neo4j, LangGraph, LangChain, Redis, Celery, or other major infrastructure unless there is a clear implementation need.

Favor understandable, maintainable code over framework complexity.

---

# 3. GITHUB REPOSITORY INGESTION

Implement repository ingestion using the GitHub App integration already present in the project.

The system should support authorized repositories accessible through the existing GitHub App installation.

### Repository Selection

Users should be able to:

- View repositories available to their authorized installation.
- Select a repository for analysis.
- View basic repository metadata.
- Choose the branch to analyze.
- Start a repository indexing job.
- View indexing progress and errors.
- Re-index a repository when needed.

### Repository Retrieval

Prefer securely cloning repositories into a temporary, isolated workspace using an appropriately scoped GitHub App installation token.

If the existing architecture uses GitHub REST APIs, reuse those integrations where appropriate.

Implement:

- Repository access validation.
- Branch and commit SHA resolution.
- Temporary repository storage.
- Clone/download failure handling.
- Repository size and file limits.
- File filtering.
- Cleanup after processing.
- Authentication expiration handling.

Never send GitHub installation tokens to the frontend.

Never log tokens or secrets.

Never execute untrusted repository code during indexing.

Ignore common irrelevant directories, including:

- `.git`
- `node_modules`
- `venv`
- `.venv`
- `__pycache__`
- `dist`
- `build`
- `.next`
- generated dependency directories

Also respect applicable `.gitignore` rules where appropriate.

Do not index secrets, binary files, oversized generated files, or known credential files.

Store the indexed commit SHA so graph data and source references always correspond to a specific repository snapshot.

### Indexing Status

Expose progress states such as:

- Queued
- Fetching repository
- Discovering files
- Parsing source code
- Resolving relationships
- Building graph
- Preparing search index
- Completed
- Failed

The frontend should display actual backend progress rather than simulate it.

---

# 4. SOURCE-CODE ANALYSIS ENGINE

This is one of the most important parts of the application.

**Do not use an LLM to create the initial code graph.**

The code graph must be constructed primarily through deterministic parsing and static analysis.

### Initial Language Support

Start with Python.

Design extensible parser interfaces so TypeScript and JavaScript support can be added later without redesigning the entire system.

Do not claim unsupported languages are fully analyzed.

For Python, use the standard AST library where useful, alongside Tree-sitter if beneficial.

### Extract the Following

For each repository, attempt to identify:

- Directories
- Python packages
- Modules
- Source files
- Classes
- Functions
- Methods
- Function parameters
- Return annotations
- Decorators
- Imports
- Class inheritance
- Function calls
- Class instantiation
- Global variables where relevant
- Exceptions and error handling
- Async functions
- Relevant configuration files

For recognized frameworks such as FastAPI, also attempt to identify:

- API routes
- HTTP methods
- Route handler functions
- Router inclusion relationships
- Dependency injection declarations
- Request and response models

Framework-specific extraction must remain separate from generic Python parsing.

### Static Resolution

Build symbol tables and basic reference resolution.

Resolve:

- Local imports.
- Relative imports.
- References to symbols within the same module.
- Statically identifiable cross-module function calls.
- Class methods where resolution is reliable.

When call resolution is ambiguous or dynamic, preserve the unresolved reference rather than inventing a target.

Each extracted symbol must include its source file and line range.

### Parser Architecture

Use an extensible interface such as:

```python
class LanguageParser:
    def parse_file(self
    def parse_file(self