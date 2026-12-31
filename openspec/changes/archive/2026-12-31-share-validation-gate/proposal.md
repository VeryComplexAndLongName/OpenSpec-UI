## Why

The internal quality workflow in ADR 0059 leaves the PR validation and aggregate gate queued on the dedicated host while the repository's Dev runner is idle. Both jobs fit the shared runner profile.

## What Changes

Extend the shared checks label to OpenSpec validation and the aggregate gate. Preserve the existing prerequisites, event filters, result handling and job limits.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `gitea-quality`: share validation and the final gate across eligible runners.
- `gitea-quality`: keep the production audit green with the patched WebSocket dependency required by the server and CLI.

## Changelog

The routing change is internal. Affected deliveries: @openspec-ui/server, @openspec-ui/cli and openspec-ui-vscode.

- The local Workbench server now uses a patched WebSocket library to prevent malformed frames from blocking the server or exhausting memory. This also covers the server launched by the CLI and the optional local server in VS Code.

## Verification

The web UI transport and server scheduled-run contracts passed in the full quality run. See [the recorded checks](tasks.md#2-verify-the-live-queue). A busy runner can still queue checks.
