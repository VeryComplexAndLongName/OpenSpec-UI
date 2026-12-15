## Why

OpenSpec 2.4 can bind a separate planning Store checkout to each code worktree. The registered Store path in Workbench may then differ from the path where OpenSpec would read or write the current change.

## What Changes

- Show the CLI-resolved planning root in OpenSpec Locations in VS Code and standalone, with an explicit dedicated or shared Store label.
- Show an unresolved binding as unavailable while keeping the registered Store and Workset lists available.
- Show the resolved root when browsing a Store catalog and document how to check the destination before an OpenSpec skill applies or archives a change.

## Capabilities

### Modified Capabilities

- openspec-workbench: Inspect which OpenSpec planning checkout the selected workspace uses.

## Impact

Shared core, standalone and VS Code location surfaces, and user documentation.

## Changelog

### VS Code extension and standalone app

- OpenSpec Locations shows the planning path for this workspace and distinguishes dedicated Store checkouts from shared ones. It also shows when OpenSpec cannot resolve a required binding.
