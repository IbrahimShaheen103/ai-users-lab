# Brief and return forms

Copy these example JSON records into two files. Pin actual values before dispatch. Include the relevant AGENTS.md constraints, glossary and approved excerpts. Do not send unrelated context. Require exact file ownership.

```json
{
 "task":"R","objective":"Reject stale reports","requirements":{"R1":"Reject a mismatched revision"},
 "revision":"0123456789abcdef0123456789abcdef01234567","branch":"codex/check","worktree":"/tmp/check",
 "owned":["check.mjs"],"excluded":["everything else"],"dependencies":[],
 "interfaces":["check(report, revision) returns boolean"],"checks":["node --test check.test.mjs"],
 "permissions":["read project","edit owned files","run listed checks"],"remaining":2
}
```

```json
{
 "task":"R","branch":"codex/check","revision":"0123456789abcdef0123456789abcdef01234567",
 "status":"partial","diff":"pending check.mjs","changes":["check.mjs"],
 "behavior":"Rejects stale revisions","dependencies":[],"interfaces":["check(report, revision) returns boolean"],
 "results":{"R1":{"status":"unverified","substitute":true,"evidence":["synthetic check passed"],"command":"node --test check.test.mjs"}},
 "gaps":["real report pending"],"risks":["format may differ"],"decisions":[],"remaining":2,"next":"Run with actual report"
}
```

Use completed, partial or blocked. Record a commit or pending diff, commands, outputs, logs and browser traces. For each requirement report passed, failed or unverified. Identify substitutes and real integration gaps. Record unresolved decisions. Run `node scripts/validate.mjs brief.json handoff.json` from this skill directory. Independently check the actual diff and evidence before accepting work.
