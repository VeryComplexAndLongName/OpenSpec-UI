## Why

The internal quality workflow in ADR 0059 queues builds behind the dedicated runner even when the repository's Dev runner is idle. Gitea matches registered labels. The Dev runner lacks the workflow label, and sharing the publication label would expose release jobs to the wrong host.

## What Changes

Share a checks-only label between the two runners for the build and dependency review. Keep existing job limits, triggers and required results.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `gitea-quality`: allow either runner to serve eligible checks.

## Changelog

No public delivery changes. Only internal CI routing changes.

## Verification

The Workbench quality run passed the web UI transport and server scheduled-run contracts. See [the recorded checks](tasks.md#2-verify-the-live-queue). The first build on a cold Dev cache can still take longer than a local build.
