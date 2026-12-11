---
name: test-stage
description: Independently verify one completed stage against STAGES.md and report evidence without editing code. Use after a stage handoff, not to implement or advance a stage.
---

1. Read `AGENTS.md`, `STAGES.md`, and the Developer's handoff. Test only the requested stage.
2. Verify each acceptance criterion directly. For UI checks, use the running app when possible; a green build alone does not prove the UI works.
3. Report each criterion as PASS, FAIL, or BLOCKED. State what you checked and observed. If a check cannot run, explain why; do not mark it PASS.
4. Report whether the stage can advance. If anything fails or is blocked, send the evidence to the Tech Lead and stop. Do not edit code or start the next stage.
