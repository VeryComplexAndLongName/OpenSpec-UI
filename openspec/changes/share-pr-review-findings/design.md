## Context

The existing findings ledger records local status and commit context.
Reviewers can use the pull request as a handoff without deploying a new
storage service.

## Decisions

Use the unique open request for the current branch of the configured origin.
Require its published head to match the reviewed commit, and show the
destination and proposed Markdown before asking for confirmation.

A marker identifies the Workbench findings comment for this change.
Enumerate a bounded comment list, find the authenticated author, and refuse
ambiguous own comments or an incomplete listing. Edit only that author's
matching comment, or create one if none exists. The action never updates
another reviewer's comment or deletes any comment.

Pin confirmation to destination, account, reviewed head, local findings and
previous comment contents. Read them again before writing and refuse a
stale preview. Serialize writes within the running app. Recover from an
uncertain response through a new preview that reads the forge. The API
cannot guarantee exactly one remote write across independent clients,
and duplicate own comments require operator review.

Reuse the established worktree mutation guard in standalone and VS Code.
Read and render finding text as data. Submit as the configured account only
when the user confirms. The test suite uses a local Git fixture and stubbed
forge responses.
