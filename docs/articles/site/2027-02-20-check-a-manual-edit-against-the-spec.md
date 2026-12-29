---
title: "Check a manual edit against the spec"
summary: "Use the changed paths and line numbers to find requirements worth reviewing after a manual edit."
cover: "cover.png"
cover_alt: "A magnifying lens highlights one amber line on a paper document next to a blue specification card."
---

A hotfix changes the code that expires a session. The tests pass. A colleague asks whether the rule in the specification still describes the behavior.

Start with the patch. A line in `src/session.ts` might change the timeout from fifteen minutes to five. A line in the same file might just rename a variable. The two edits deserve different decisions.

## Find the relevant requirement

From an active change's actions in OpenSpec Workbench, choose **Find Spec Drift**. Leave the input blank for tracked local edits against HEAD. To review a commit with a single parent, enter its full ID.

Suppose an earlier change declared `src/` in `change-scope.json` and modified the Session expires requirement. The report can connect `src/session.ts:42` to that requirement and show the declaration that led to the match. The line number points to the first changed block in the file.

A suggestion gives you a place to start. Read the actual patch and compare the behavior with the requirement and its scenarios. If the code now expires a session after five minutes, check what the specification promises and whether the shorter timeout was intentional.

## Decide what needs to change

If the shorter timeout was approved, create a change that updates the requirement and covers the new boundary. If the old behavior is still required, fix the implementation. For a variable rename, you can leave the requirement alone.

Check the unmatched files too. If a past change never declared its scope, the report may miss the connection. It skips untracked files and binary data and leaves the specification untouched.
