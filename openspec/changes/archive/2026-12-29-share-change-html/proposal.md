## Why

ADR 0001 gives both hosts a single source of change information. Reviewers without repository access need a portable brief, and a manual edit can leave a requirement stale without a corresponding delta.

## What Changes

Add Show Change Brief and Find Spec Drift to active change actions. Save the planning text and unanswered questions as offline HTML. Compare a local patch or a selected commit with declared scopes and requirement deltas.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `openspec-workbench`

## Impact

Shared Core and the existing standalone and VS Code delivery paths (ADR 0001).

## Changelog

Affected deliveries: openspec-ui-vscode, @openspec-ui/server.

- Save an offline HTML brief from the change actions. It includes the working proposal, design, spec deltas and unanswered operator questions for review outside the repository.
- Find candidate requirements for manual edits using a local diff or a commit. Inspect the file and line evidence before deciding whether the specification needs an update.
