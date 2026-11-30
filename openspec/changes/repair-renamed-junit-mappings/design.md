## Context

A scenario can be renamed, moved, or removed. Its old name alone cannot prove
which new scenario should inherit its tests. An unresolved mapping remains
useful as evidence of a prior association and must be visible for a reviewer.

## Decisions

Parse structural and uniqueness constraints separately from resolving scenario
identities against the reviewed commit. Report unresolved rows and continue
to use valid rows. Duplicate scenario keys or testcase keys still make an
invalid mapping.

The reviewer explicitly chooses the old row and a currently present scenario.
Repair moves the row's exact test identities and deduplicates any identities
already linked to the target. It does not infer that a missing scenario is a
rename, require a fresh JUnit import, or update the evidence's tested commit.

Use the existing mapping preview and save transaction, pinned to the reviewed
commit and the mapping bytes. A source row newly resolved to a current scenario
or changed since the preview must be reviewed again. Paths and mapping size
remain subject to the existing transaction checks. Workbench never commits
the repair on the user's behalf.
