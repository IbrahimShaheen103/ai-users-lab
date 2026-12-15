<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project architecture

- Apply SOLID where it improves the code, especially single responsibility. Do not add interfaces, layers, or design patterns just to follow a rule.
- Follow the conventions of the installed Next.js App Router. Prefer Server Components; use Client Components only when interactivity or browser APIs require them.
- Keep routes focused on composing the page. Use the root layout for the shared header, navigation, and footer.
- Keep the JSONPlaceholder request and response handling separate from the Users table. The table receives typed data through props and does not fetch it.
- Keep components close to the feature that owns them. Extract shared components when there is real reuse; do not build a generic table for one screen.
- Use explicit TypeScript types at the data boundary. Keep loading, empty, and error states distinct.
- Do not add dependencies or architecture beyond the approved scope. The Tech Lead should flag unnecessary abstractions during review.

## Agent skills

### Issue tracker

Track issues and specs in GitHub Issues for `IbrahimShaheen103/ai-users-lab`. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the five default triage labels. See `docs/agents/triage-labels.md`.

### Domain docs

Use a single-context layout with `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
