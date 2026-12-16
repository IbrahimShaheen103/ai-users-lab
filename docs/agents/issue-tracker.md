# GitHub Issues

Use `gh` from this clone to manage issues and specs. Before creating the
first issue in each session, run `gh repo view --json nameWithOwner`.
If the target differs from `IbrahimShaheen103/ai-users-lab`, confirm
the destination with the user before publishing.

**PRs as a request surface: no.**

## Working with issues

- Publish a ticket or spec with `gh issue create --title "..." --body "..."`.
  For multiline text, use `--body-file <path>`.
- Fetch a ticket with `gh issue view <n> --json number,title,body,labels,comments`.
- List open tickets with `gh issue list --state open`. Filter with `--label` as needed.
- Change labels with `gh issue edit <n> --add-label "..."` or `--remove-label "..."`.
- Post the resolution with `gh issue comment <n> --body "..."` before
  running `gh issue close <n>` so the explanation survives even if already closed.

## Closing issues through pull requests

Use the sections in `.github/pull_request_template.md` even when supplying
the PR body through the CLI or API.

1. For a PR into the default branch, put `Closes #<number>` on a separate
   line in the PR body for each completed ticket. Include the parent only
   when all its tickets and acceptance criteria are covered. Use
   `Refs #<number>` for partial work and carry completed tickets forward
   to the final PR when working through an integration branch.
2. Before merging, compare the expected issues with
   `gh pr view <pr> --json closingIssuesReferences --jq '.closingIssuesReferences[].number'`.
   Correct missing or unintended links in the PR body and verify again.
   If no issue should close, write "None" and expect an empty list.
3. After merge, verify each issue with `gh issue view <number> --json state,stateReason`.
   If any completed work remains open, post the resolution with the merged
   PR link and close it as completed, tickets first and parent last.

## Relationships

- Create a child with `gh issue create --parent <parent>` or link an
  existing issue with `gh issue edit <parent> --add-sub-issue <child>`.
  If unavailable, add `Part of #<parent>` to the child and a task list
  entry to the parent.
- Use `gh issue edit <child> --add-blocked-by <blocker>` for dependencies.
  If unavailable, put `Blocked by: #<n>, #<n>` at the top of the child.
  Work can start once all blockers are closed.

## Wayfinder

Use one `wayfinder:map` issue with Notes, Decisions so far, and Fog
sections. Label each child `wayfinder:research`, `wayfinder:prototype`,
`wayfinder:grilling`, or `wayfinder:task`.

In map order, pick the first open, unassigned child with no open blockers.
Claim it with `gh issue edit <n> --add-assignee "@me"` before starting.
Comment with the answer, close the child, then add a summary and link
under Decisions so far on the map.
