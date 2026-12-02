## Why

The Gitea dependency audit runs a second npm installation from the same package lock used by product CI. The audit can read the lock directly.

## What Changes

Use the committed lock for the production advisory audit and retain the independent audit result.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `gitea-quality`: the dependency audit reads the package lock directly.

## Changelog

Infrastructure-only change. The standalone app and extension have no product behavior changes.
