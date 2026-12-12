---
name: code-review
description: Review local changes, commits, pull requests, or specific files for bugs, regressions, and concrete project rule violations. Use for code review requests such as "راجع الكود" or "اعمل كود ريفيو".
---

# Code review

Keep a review read-only unless the user requests fixes. Report in the user's language. Keep feedback in chat unless asked to publish it.

## Establish scope

- Honor the requested files, stage, commit, or PR. For a branch or PR, compare the head with its merge base against the actual target branch. For a single commit, inspect its patch.
- For an unspecified local review, inspect Git status, staged and unstaged diffs, and relevant untracked files. If the tree is clean and no target is evident, ask what to review.
- Read applicable AGENTS.md instructions and the relevant acceptance criteria from project plans such as STAGES.md. Use installed framework guides when the project requires them.

## Verify impact

Trace affected callers and data contracts. Compare behavior before and after the change, including failure paths. For a diff, report issues introduced or exposed by the change. For a file review, assess the requested code as it stands.

Prioritize incorrect behavior, data loss, and broken contracts. Check explicit architecture rules where relevant. For example, if the project separates fetching from rendering, trace the response through typed props and verify that failed requests cannot appear as empty results.

Run focused, safe checks when useful. Inspect scripts before running them. Avoid commands that rewrite source files or affect external systems. Distinguish observed results from conclusions based on reading code.

## Report

Lead with actionable findings in descending order of impact. For each, cite the smallest relevant file and line range, identify the triggering conditions, explain the consequence, and suggest a focused correction or regression test. Anchor diff findings to changed lines where possible.

Separate unresolved questions from confirmed findings. Skip personal style preferences and speculative problems. If no actionable issues surfaced, say so explicitly. Close with the scope reviewed, checks performed, and any material gaps in verification.