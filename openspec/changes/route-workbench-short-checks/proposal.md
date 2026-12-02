## Why

The shared executor budget in the Gitea quality specification makes short jobs wait behind Workbench builds and browser checks. The production dependency audit and authored changeset verification fit the existing short-job CPU and memory bounds.

## What Changes

- Route the production npm audit and authored changeset check to the existing `ci-short` label.
- Preserve their current bounds, conditions, status names, and place in the quality gate.
- Compare Workbench and ordinary pull request queue times after two to three business days of operation.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `gitea-quality`: use the short-job pool for two lightweight checks.

## Changelog

No public delivery changes. This pilot changes internal CI routing.
