## Why

Review found a risk of mistaking a passing suite or a previous commit for evidence about a newly implemented scenario. Pipeline operators need the gaps before deciding to continue.

## What Changes

Show a read-only scenario report after successful Apply. Group gaps by reason and offer a copyable follow-up in the run log.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `agentic-harness`

## Impact

Shared Core and the existing standalone and VS Code delivery paths (ADR 0001).

## Changelog

Affected deliveries: openspec-ui-vscode, @openspec-ui/server, @openspec-ui/cli.

- Pipeline shows missing scenario links and JUnit results after Apply. Expand the report to copy follow-up tasks and distinguish historical results from observations on the current commit.
