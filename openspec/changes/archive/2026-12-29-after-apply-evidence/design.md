## Decisions

This follows check-scope-after-apply, which checks files against declared paths. The scenario check addresses the separate risk of missing test evidence.

Use PR Review scenario and JUnit identities against the active worktree. Reading only HEAD would miss edits made by Apply. Mark dirty or different revisions historical. Extend progress with optional applyScenarios for the shared UI. Both existing adapters forward progress and older consumers retain the plain message. Avoid a new gate because missing evidence is not a failed test.

## Non-Goals

No automatic edits to user specifications or changes to approval gates.

## Risks / Trade-offs

Treat repository text as untrusted. Cap input and display sizes and report incomplete results explicitly. Verify both delivery paths through their shared contract.

## Verification

Gitea Quality run 18996 passed on the reviewed implementation head. The targeted checks and test coverage are recorded in tasks.md.
Strict canonical validation found the same 58 pre-existing warnings before and after synchronization.
