## 1. Scope comparison

- [x] 1.1 Reuse the committed scope reader, schema and path matcher from PR Review. Cover missing and invalid declarations, an unavailable checkpoint, skipped paths, path limits and renames in `change-scope.test.ts`.
- [x] 1.2 Compare the Apply checkpoint against the starting declaration in the Harness. Exercise a real temporary Git worktree in `harness-chain-runner.test.ts` with old dirty files, a new outside file and a declaration modified by Apply. Verify that the progress event precedes Verify.
- [x] 1.3 Document the action and coverage in `docs/how-to/review-change-scope.md` and `HARNESS.md`. Add the public-delivery changeset using the proposal copy.
- [x] 1.4 Run the targeted change-scope and Harness tests, changed-path lint, Core typecheck, and strict OpenSpec validation. Record the commands and outcomes before committing.

## Local verification

- The pinned npm 10.9.0 and Node 24.21.0 ran the Core Vitest project for `src/change-scope.test.ts` and `src/harness-chain-runner.test.ts` with `-t 'scope|ticked nothing'`. All 30 selected tests passed.
- ESLint passed for the four changed Core source and test paths. Core typecheck, changeset lint, strict change validation and `git diff --check` passed.
- The Harness test ran against a real Git fixture, observed the unchanged dirty file and the staged plan's starting declaration, verified the report precedes Verify, and checked that HEAD was unchanged.

Full verification passed in Gitea Quality run 9356 on implementation head d504997a890f688965ed3e014a044bad06c98a8a.
