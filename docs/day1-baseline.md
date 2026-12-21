# Day 1 baseline and evidence

Use the SHA pinned in [Lab 04](https://github.com/IbrahimShaheen103/ai-users-lab/issues/49#issuecomment-7911147255) after the integrated checks and the skill exercise: `c143c7b2b5ee697a263f84c392004853828dac2e`. That revision includes the validated orchestrate-feature efficiency skill from PR #71. Stop if there is no verified pin. No Saved Lists implementation belongs in that snapshot.

## Identical pilot inputs

Use the approved [specification](https://github.com/IbrahimShaheen103/ai-users-lab/issues/45) and Labs 11–15 (#56–60) as one brief for each attempt. Preserve an identical read-only export for both arms. Implement AC1–AC10 and the associated tests within the attempt, starting with its own committed contract. Do not reuse solutions. Single-agent uses one implementer. Multi-agent uses Codex coordinating up to three workers with independent ownership. Schedule any reviewer within the same cap.

Use Codex gpt-6.3-astra, medium reasoning, identical tool access, Node 24, npm ci, locked Playwright Chromium, the skill in this revision and the same two-correction policy. Confirm availability and actual settings for every role before timing. Pause for approval on mismatch. The later mixed-model exercise is separate. Use a fresh independent reviewer and the same checks for each arm. Stop after 90 minutes including verification and record the actual outcome at cutoff. Run both pilots before follow-ups. Never promote trial code during this exercise.

## Isolation

Create one independent repository per attempt from a single-commit snapshot of the pinned revision, retaining its original commit ID (for example git clone --no-local --single-branch --depth 1 --branch <pinned-branch> from a local source at the pin). Remove remote access in the worker environment. Verify git rev-parse HEAD, git branch -a and git status before use. Assign a fresh branch and unique run ID. Provide a fresh session scoped to that checkout with no access to sibling roots, shared agent memory, parent logs or other refs. Worktrees alone share Git objects and cannot enforce this. Do not dispatch if read boundaries cannot be enforced. Restrict tools to the approved checkout and checks. Keep fresh browser contexts, separate evidence folders and private scratch data. Serialize runs on the same host because the test servers use ports 3127 and 4011. Only the coordinator sees both results.

## Reproduce verification

Use a clean checkout. Run npm ci, npm run lint, npx next typegen, npx tsc --noEmit, then:

```sh
node --test --test-isolation=none "app/**/*.test.mjs" "scripts/scorecards/*.test.mjs" ".agents/skills/orchestrate-feature/scripts/*.test.mjs"
npm run build
npx playwright install chromium
npx playwright test
```

Keep LIVE_SMOKE and DEMO_FAILURE unset in the required suite. Separately set DEMO_FAILURE=1 to trigger the negative control, archive test-results and playwright-report outside the checkout and unset it before a passing rerun. LIVE_SMOKE=1 selects the optional live check. Save a separate report and never use it for required fixture evidence. Keep private logs out of Git.

Run `node scripts/baseline-smoke.mjs solo` and `node scripts/baseline-smoke.mjs multi` in the respective checkouts. Confirm the two JSON and Markdown reports identify the actual SHA and distinct runs. These are deliberately unscored dry runs.

## Scored evidence

Capture one input per attempt. Use the schema in scripts/scorecards/score.test.mjs. Record startingRevision and revisionId (tested commit), unique runId, AC1–AC10 before and after with evidence, gate IDs lint, types, node, build and playwright, independent review, unauthorizedActions, defects and retries. Include elapsedMinutes, agentMinutes, interventions, humanEffort.minutes, safetyApprovals, inputTokens (including cached), cachedInputTokens, outputTokens, coordinationTokens and cost if known. Total tokens count cached input once. Use null for unknowns. Collect all agent and reviewer usage including corrections. Avoid overlapping coordination categories. Preserve all failures. Run `node scripts/scorecards/score.mjs evidence.json --out-dir <private-run-dir>` for each attempt and again on the two workflows of three attempts each. A partial report cannot choose a winner. Keep learning scores separate.
