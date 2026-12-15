## Why

The Gitea quality jobs still install OpenSpec 1.7.0. Exercise the current upstream CLI in the same validation, VS Code integration, and standalone browser jobs that gate merges, so future work can rely on demonstrated OpenSpec 2.4 compatibility.

## What Changes

- Pin the three CLI-consuming jobs to OpenSpec 2.4.1.
- Keep the required job graph, runtime versions, and product entry points.

## Capabilities

### Modified Capabilities

- gitea-quality: Run the existing CLI-dependent checks on a single pinned OpenSpec 2.4.1 version.

## Impact

Gitea validation and integration infrastructure. No public delivery or changelog entry is affected.
