# Model selection for plans

First distinguish a controlled comparison from ordinary or mixed-model work. A controlled comparison keeps the same approved model, reasoning settings and tools across both arms. If unspecified, flag the missing baseline. Never introduce complexity-based substitutions into the comparison.

For ordinary delivery and the mixed-model exercise, recommend Codex for coordination, integration oversight and a fresh independent review. Recommend OpenCode for implementation, including fixes and refactoring. Recommend Copilot for independent test authoring. Workers still test their own behavior. Use CI for deterministic checks and reserve approval for the human. Report the configured model or “CLI default, unpinned” for Codex and Copilot when no explicit model is known.

Assess each assignment by the highest applicable complexity. These are learner-selected starting hypotheses for OpenCode, not measured rankings.

| Complexity | Evidence in the task | Candidate model |
| --- | --- | --- |
| Small | Isolated, reversible change with clear expected output | `opencode/nemotron-3.5-lightning-free` |
| Medium | Several related components or a well-defined integration with existing contracts | `opencode/mimo-v2.6-flash-free` |
| Complex | Shared contracts, recovery, concurrency, data-loss risk or cross-cutting correctness | `opencode/deepseek-v4.1-flash-free` |

Read the effective trusted delegation settings and available catalog when accessible. Distinguish proposed model, configured default, and actual availability. A catalog listing alone proves neither authorization, cost nor successful inference. Mark a mismatch as a proposed override requiring confirmation before dispatch. Never switch providers or change configuration. If access is missing, recommend a resolution and flag affected tasks while continuing independent planning.

Use comparable project results to refine future recommendations. Favor reliable acceptance and fewer blocking defects first, then compare elapsed time, total tokens including review and corrections, and human interventions. State evidence gaps. For a close or untested choice suggest a small bounded pilot. Do not run it in plan mode.
