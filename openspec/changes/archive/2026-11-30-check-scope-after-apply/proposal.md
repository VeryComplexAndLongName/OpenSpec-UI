## Why

The declared-scope check in PR Review compares committed changes. By then,
an Apply run may already have touched files the operator did not intend to
change. The Harness already captures a before and after checkpoint for Verify.

## What Changes

- Compare the paths observed during Pipeline Apply with the committed change
  scope at the start of the stage.
- Show the number and paths outside scope in the run timeline before the next
  checkpoint or stage. Report when the comparison is unavailable or limited.
- Keep the report advisory and reuse the same path rules as PR Review.

## Capabilities

### Modified Capabilities

- `agentic-harness` gains a scope report for its Apply stage.

## Impact

Shared Core supplies the report through the existing progress event used by
the standalone application and the VS Code extension. The change adds no
configuration surface and schedules no Git write.

## Changelog

Affected deliveries include `openspec-ui-vscode`, `@openspec-ui/server`, and
`@openspec-ui/cli`.

- Pipeline Apply reports paths changed outside the scope in committed
  `change-scope.json` before the next stage. The advisory uses the existing
  Apply checkpoint and shows when that checkpoint limits coverage.
