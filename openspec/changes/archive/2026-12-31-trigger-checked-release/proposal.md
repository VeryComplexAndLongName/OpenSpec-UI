## Why

The checked publication path in ADR 0059 polls every fifteen minutes even when no new revision has passed Quality. In one day 96 preparations covered seven revisions and competed with other checks.

## What Changes

Start release preparation after successful main push Quality. Keep an hourly recovery check and manual dispatch.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `gitea-quality`: trigger preparation from completed main CI and reconcile hourly.

## Changelog

No public delivery changes. Only the internal release trigger changes.

## Verification

The web UI transport and server scheduled-run contracts passed in the full quality run. See [the recorded checks](tasks.md#2-verify-the-live-queue). A missed event can still delay preparation until hourly recovery.
