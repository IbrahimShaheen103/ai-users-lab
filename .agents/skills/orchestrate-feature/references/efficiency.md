# Efficient execution

Run the following commands from this skill directory. Planning only recommends choices. Dispatch still requires the original permissions and scheduling checks.

## Choose the size of the team

Use the highest complexity in [model selection](model-selection.md). Consider dependencies, risk and logic as well as file count. For approved experiments set controlled to true and keep the assigned team and model. For ordinary work use `node scripts/efficiency.mjs strategy plan.json` with e.g. `{"controlled":false,"complexity":"medium","independent":2,"savedMinutes":8,"overheadMinutes":3}`. Estimate elapsed time saved by overlap against setup, handoff and integration costs. If uncertain use one implementer. Parallel work still needs a committed contract and at most three active slots including reviewers. Neither strategy removes independent review.

Compare candidates only within similar tasks and with the same gates, correction limits and tools. Record sample size and failures. Recommend a routing change only when quality holds, then seek approval and monitor regressions. A cheaper failed attempt still counts.

## Scope each call

Keep full source requirements and logs with the coordinator. Use `node scripts/efficiency.mjs packet input.json` for the relay brief. Supply a validated `brief`, a nonempty array of relevant `excerpts` including required rules and acceptance criteria, and optionally a short `failure` with reproducer, observed and expected results. Check coverage against the source before dispatch. Include shared contract paths. Don't send unrelated tickets, transcripts or raw logs. If information is missing, request the smallest additional excerpt. Reviewers still receive the full applicable requirements, actual diff, standards and evidence without prior verdicts.

For a local, reproducible failure prefer a fresh context for the same owner after checking partial work. For decisions that depend on prior work resume by exact session ID. Keep the same task, permissions and remaining corrections. Reproduce the failure, reserve the correction per recovery, then rerun all mandatory gates and obtain fresh review at the new revision.

## Budget and measurement

If an approved task budget exists, attach `budget` to its schedule candidate across retries and reassignments. Use cumulative input plus output including cached input once. Never invent a cap. Example at 80%: `{"limit":100000,"used":80000}`. At a checkpoint save the partial diff, verification, spend and next step in the private journal. Estimate remaining work including review. A matching `"checkpoint":{"used":80000,"remainingEstimate":15000}` permits another call. Reassess after usage changes. Pause for unknown spend, insufficient balance or exhaustion. Never skip checks to fit a budget. This evaluates between calls and cannot terminate an in-flight turn.

Run `node scripts/efficiency.mjs measure relay-directory` for every stage including failures. Store the result with role, revision, brief size, quality gates, review verdict, retries and elapsed wall time in the private journal. Missing usage stays unknown. Separate simultaneous agent minutes from elapsed time. Measure full verification separately when comparing worker calls. Never claim savings from brief size alone.
