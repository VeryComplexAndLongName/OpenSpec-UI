## Why

JUnit test mappings use the exact scenario and requirement headings. Editing
a heading leaves the original mapping behind, and one such row can hide
valid associations elsewhere in PR Review.

## What Changes

- Identify test mappings whose former scenario is absent from the reviewed
  delta. Continue displaying evidence for valid rows.
- Let the reviewer select an unmapped former scenario and its current target,
  preview the proposed `scenario-tests.json` change, and confirm the write.
- Preserve the exact testcase identities and the report's existing revision
  and provenance rules.

## Capabilities

### Modified Capabilities

- `pr-review` gains a repair action for unresolved scenario test mappings.

## Impact

Core handles detection and edit validation. The standalone app and VS Code
use the existing PR Review and mapping preview paths.

## Changelog

Affected deliveries include `openspec-ui-vscode`, `@openspec-ui/server`, and
`@openspec-ui/cli`.

- In PR Review, see which JUnit mappings point to a scenario heading that is
  absent. Select the current scenario and preview the mapping repair before
  saving, keeping the former scenario's exact testcase associations.
