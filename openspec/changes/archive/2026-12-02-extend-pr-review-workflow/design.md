## Decisions

Keep merge readiness a read-only observation. Pin the check results and forge
decision to the same published head; disclose a changed or unavailable target,
partial rules, pending checks and unresolved local findings. Use the existing
forge check refresh so opening the review does not add another network operation.

Validate baseline XML with the current parser and preserve its declared tested
commit separately from the current snapshot. Compare only the full PR comparison,
at its known target and reviewed commit. Preserve uncertainty for ambiguous or
absent testcases. Render changes by exact classname and name, including the
scenario links currently committed beside the change.

Use the built-in PR Review example as the entry point to an isolated exercise.
The sample's scope, mapping and verification results stay separate from the
operator's working copy, credentials and real requests.

Read canonical headings and matching deltas through shared Core. Use exact
capability and requirement names, retain source file and line, and disclose
bounded history searches. Use the existing Git history for introduction
evidence and the current checkout for proposals.

## Verification

Run the new Core tests and the affected review, forge and host contract tests.
Run scoped typechecks and lint. Gitea runs complete verification.

## Verification

Gitea Quality run 10242 passed on implementation head 0ad36647bafde9a9662003d93c755c37729c4e94. Reviewed the exact implementation. Merge readiness qualifies CI and merge signals by published revision and counts Gitea approvals only as a conservative blocker. Baseline JUnit uses a separate bounded snapshot and preserves the imported result and worktree write guard. The example uses disposable sample data, and history reads exact capability and heading matches with bounded repository sources. Scoped Core, native, standalone, authenticated HTTP, Chromium, typechecking, lint, proposal and changeset checks passed. First Gitea run exposed a menu context outside the existing parser and two unregistered notifications. The revised manifest and generated message register pass their scoped checks, authenticated history REST and affected host typechecks.
