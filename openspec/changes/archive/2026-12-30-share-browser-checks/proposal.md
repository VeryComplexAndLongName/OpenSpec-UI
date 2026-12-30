## Why

The internal quality workflow in ADR 0059 leaves the repository-scoped Dev runner idle while browser and extension checks queue on the dedicated host. Both checks use a Playwright image that must be present on Dev before sharing them.

## What Changes

Use the shared checks label for standalone browser and VS Code extension jobs. Keep their images, test steps, resource limits and required results.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `gitea-quality`: share browser and extension checks across eligible runners.

## Changelog

No public delivery changes. Only internal CI routing changes.

## Verification

The web UI transport and server scheduled-run contracts passed in the full quality run. See [the recorded checks](tasks.md#2-verify-the-live-queue). External editor downloads can still add time to a cold run.
