## Why

The internal quality workflow in ADR 0059 leaves the PR validation and aggregate gate queued on the dedicated host while the repository's Dev runner is idle. Both jobs fit the shared runner profile.

## What Changes

Extend the shared checks label to OpenSpec validation and the aggregate gate. Preserve the existing prerequisites, event filters, result handling and job limits.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `gitea-quality`: share validation and the final gate across eligible runners.

## Changelog

No public delivery changes. Only internal CI routing changes.
