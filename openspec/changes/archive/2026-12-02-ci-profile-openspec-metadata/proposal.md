## Why

ADR 0061 reserves the shared host budget for OpenSpec CI. Git metadata and acceptance jobs currently use the browser build limits, causing avoidable contention with other repositories.

## What Changes

Use lower Docker limits on dependency review, changeset verification and the final quality gate. Keep existing workflows, conditions and required results.

## Capabilities

### New Capabilities

### Modified Capabilities

- gitea-quality: Apply the lightweight container budget to metadata jobs.

## Impact

Gitea Actions on hppiigit. No application or extension runtime behavior changes.

## Changelog

This changes CI scheduling for maintainers. No product release note is needed.
