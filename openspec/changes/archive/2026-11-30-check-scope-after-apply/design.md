## Context

PR Review reads `change-scope.json` from the reviewed commit. The Harness
already captures the worktree around Apply to supply Verify with real changes.
An untouched edit from before Apply is present in both snapshots.

## Decisions

Parse the declaration from the starting HEAD, applying the same limits,
case-sensitive path matching and implicit planning directory as PR Review.
An absent declaration opts out. An invalid declaration gets an unavailable
report. Changing the declaration during Apply does not change this run's
comparison.

Reuse the finalized Apply checkpoint. Compare observed file contents over the
whole Apply stage, including retries. Show both paths when a rename appears
as an addition and a deletion. Skip paths whose contents the checkpoint could
not read under its configured limits. Report the limits next to the result.
An unavailable checkpoint cannot support a zero-path result.

Publish a bounded progress message before the usual checkpoint or next stage.
Existing autonomy, task and spend checks still control execution. Report time-window
observations without attributing concurrent edits to the agent. Manual Git
commits and unmanaged external runs are outside this MVP.

## Verification

Test the shared path matcher, the pre-Apply baseline, outside-path reporting,
declaration changes during Apply, and event order through the Harness.

## Verification

Gitea Quality run 9356 passed on implementation head d504997a890f688965ed3e014a044bad06c98a8a. Reviewed the Apply integration and both host consumers of the existing progress event. The starting commit fixes the scope for the stage. The finalized checkpoint compares file contents over Apply, preserves the preexisting worktree baseline, and treats skipped or unavailable evidence explicitly. The report is bounded, labels the comparison advisory, and does not introduce a Git write or alter an existing confirmation requirement. The focused real-Git Harness case verifies that it appears before Verify.
