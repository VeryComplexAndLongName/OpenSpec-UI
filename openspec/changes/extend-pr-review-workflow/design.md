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
