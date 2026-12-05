## Why

PR Review currently starts from a local active change. A reviewer who receives
a public PR link has to prepare a checkout before viewing OpenSpec and CI
evidence. Release readers also lack a requirement-level comparison between
two Git tags.

## What Changes

- Open a public GitHub pull request by URL in the two Workbench hosts. Read
  the published commit, its patch, changed OpenSpec deltas and observed
  checks without creating a checkout.
- Compare two local Git release tags by the canonical requirements at their
  commits. Show added, modified and removed requirements and matching
  archived OpenSpec changes, with their recorded test associations and any
  available verification notes.
- Copy both reports for use in review and release notes.

## Capabilities

- `pr-review`: public GitHub PR links as a read-only entry point.
- `release-requirement-comparison`: compare canonical requirements and
  archive evidence between local tags.

## Changelog

- Standalone Workbench and VS Code: Open a public GitHub PR link to inspect
  its committed OpenSpec changes and observed checks.
- Standalone Workbench and VS Code: Compare two local tags to see requirement
  changes, matching archives and their test evidence, then copy a release summary.
