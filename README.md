# AI Users Lab

A small Next.js app built to practice **multi-agent software delivery with Codex**. The app is intentionally simple: the focus is how agents plan work, hand it off, and verify the result in a browser. The app itself does not call a model or require an AI API key.

## What the app does

- **Home** (`/`) and **About** (`/about`) are static pages with a shared header, navigation, and footer.
- **Users** (`/users`) shows names, email addresses, and companies from [DummyJSON](https://dummyjson.com/docs/users), with separate loading, empty, and error states.
- The Users route keeps [fetching and response mapping](app/users/get-users.ts) separate from [table rendering](app/users/users-table.tsx). On narrow screens, the table can scroll inside its own container without making the whole page scroll sideways.

**Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, and ESLint.

## Run locally

With Node.js and npm installed, run these commands from the repository root:

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The Users page needs network access to `dummyjson.com`.

## How the agents worked together

1. **Plan:** Use `$plan-app` to capture requirements and acceptance criteria in [PLAN.md](PLAN.md).
2. **Split:** Use `$split-plan` to define the implementation stages and their checks in [STAGES.md](STAGES.md).
3. **Delegate:** The **Tech Lead** coordinates real Codex subagents. **Business** confirms scope, **Designer** proposes the UI, and **Developer** implements one stage with `$implement-stage`.
4. **Verify:** The **Tester** independently checks the stage with `$test-stage` and reports **PASS**, **FAIL**, or **BLOCKED** with evidence. A confirmed failure goes back to the Developer for a focused fix and retest. A blocked check is reported, not counted as a pass.

Project conventions live in [AGENTS.md](AGENTS.md). Reusable skill definitions are in [.agents/skills/](.agents/skills/), and the custom subagent configurations are in [.codex/agents/](.codex/agents/). The lab also includes `$responsive-design` for viewport checks and `$git-commit` for scoped commits.

## Verification from the lab

- The Tester matched a rendered Users row against the live DummyJSON response and exercised loading, empty, and error states with controlled responses.
- Playwright checked Home, the Users layout, and shared navigation at **375 × 812** and **1440 × 900**. Neither page scrolled horizontally at the document level.
- Lint and TypeScript checks passed. The production build was not verified in the Windows lab run: compilation completed, but a worker failed to start with `EPERM`.

The Playwright checks were run during the exercise; this repository does not bundle an automated browser test suite.
