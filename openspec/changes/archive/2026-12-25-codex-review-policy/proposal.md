# Codex review policy

## Why

The owner delegated review to Codex. Repeated confirmation requests delay ordinary merges.

## What Changes

Document the delegation, record the reviewer in the PR and use the supported per-change Workbench setting. Keep CI and independent branch protection requirements.

## Capabilities

### New Capabilities

- `codex-review-policy`: delegated review instructions for coding agents.

### Modified Capabilities

None.

## Impact

Agent instructions and, where applicable, the default review agent. No runtime, public API, deployment or data changes.

## Changelog

No public delivery changes. This policy applies only to development of this repository.

## Verification

Gitea run 17705 for PR #55 passed, including packages/server/src/scheduled-runs-contract.test.ts (four HTTP contract tests). No protocol changes. See [task evidence](tasks.md). No unresolved risks were identified in the checked scope.
