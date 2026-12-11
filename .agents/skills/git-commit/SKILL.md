---
name: git-commit
description: Review and commit the related changes for the requested work together in one Git commit.
---

1. Review `git status` and the diff to identify changes related to the user's requested work.
2. If staged changes include unrelated work, or the related and unrelated edits cannot be separated safely, stop and ask how to handle them. Do not include unrelated changes in the commit.
3. Stage the related changes and review the staged diff. Commit them together as one commit with a concise message that describes the work.
4. Confirm the commit succeeded and report its short hash, message, and included changes. Do not amend or rewrite existing commits unless the user explicitly asks.
