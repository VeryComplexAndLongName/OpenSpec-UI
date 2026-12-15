## Decision

Read the current directory's planning target using the upstream `openspec context --json` command, separately from Store and Workset catalogs. The upstream command applies workspace and Git worktree binding rules. A catalog lists a registered checkout and cannot identify the current write target on its own.

Core decodes the resolved root and its optional store and binding fields. The existing Locations response carries that result to standalone, and the extension receives the same result directly. CLI failure reports remain visible without making the catalog unavailable. An older CLI with no compatible context command reports an unavailable target.

The view is read-only. Workbench's repo-local execution and archive preview stay scoped to their existing workspace. The guide explains when to use the upstream workflow for an external planning Store.

## Verification

The Core adapter, authenticated HTTP Locations contract, standalone Locations dialog, and native VS Code report tests passed, including distinct dedicated and registered paths. A real OpenSpec 2.4.1 smoke test also passed for shared, unbound, bound and moved checkouts. See tasks 2.1 and 2.2. The feature reports the CLI's read-only location; writes to external Stores through Workbench Pipeline remain outside this change.

## Verification

Gitea Quality run 14560 passed on the reviewed implementation head. The targeted checks and test coverage are recorded in tasks.md.
Strict canonical validation found the same 12 pre-existing warnings before and after synchronization.
