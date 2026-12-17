# AI Users Lab

A small Next.js app built to practice **multi-agent software delivery with Codex**. The app is intentionally simple: the focus is how agents plan work, hand it off, and verify the result in a browser. The app itself does not call a model or require an AI API key.

## What the app does

- **Home** (`/`) and **About** (`/about`) are static pages with a shared header, navigation, and footer.
- **Users** (`/users`) lets you search, sort and page through the [DummyJSON](https://dummyjson.com/docs/users) directory. Expand a row for a quick preview or choose **View full profile**. Rows become cards on narrow screens.
- **Profiles** (`/users/[id]`) show available contact, employment, location and education details. Copy a direct link, explore up to four colleagues or choose **View org chart** to locate that employee. Back returns to your previous results, chart or profile.
- **Companies** (`/companies`) groups employees by department. Zoom and pan a chart, expand departments and open an employee preview. A link such as `/companies/[key]?employee=123` highlights a member of that company without opening the preview.

The [directory loader](app/users/get-users.ts) validates records before rendering. Only unique positive safe integer IDs have profiles. Empty results, missing people and failed loads have separate recovery paths.

**Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, and ESLint.

## Run locally

With Node.js and npm installed, run these commands from the repository root:

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Directory, profile and company pages need access to `dummyjson.com`.

## Verification

Run from the repository root with Node.js 24.

```bash
node --test --test-isolation=none "app/**/*.test.mjs"
npm run lint
npx tsc --noEmit
npm run build
```

See the [profile checks](docs/profile-browser-checks.md), [directory checks](docs/directory-browser-checks.md) and [company checks](docs/companies-browser-checks.md) for browser scenarios and limitations. Browser automation runs separately from the Node suite.

## Project workflow

The original [plan](PLAN.md) and [stages](STAGES.md) describe the first lab exercise. Current work follows [AGENTS.md](AGENTS.md) and the [GitHub issue workflow](docs/agents/issue-tracker.md). The [profile specification](https://github.com/IbrahimShaheen103/ai-users-lab/issues/28) tracks implementation, independent review and test results for each ticket.
