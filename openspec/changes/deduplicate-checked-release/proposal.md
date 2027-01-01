## Why

The checked publication path in ADR 0059 repeatedly assigns a producer to an unchanged main revision. A successful Quality event and the timer can also queue preparation for the same commit.

## What Changes

- Check for missed Quality notifications every two hours on a short runner.
- Skip preparation when the same main commit already has a producer attempt. Keep manual retries available.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `gitea-quality`: reconcile checked releases by commit.

## Impact

Scheduled runs use read-only history before allocating the producer. Failed attempts require manual recovery.

## Changelog

No public delivery changes. Only internal release scheduling changes.
