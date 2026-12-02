## Why

Reviewers currently assemble separate commit, CI, test and finding signals to decide what to do next. [ADR 0001](../../../docs/adr/0001-shared-core-two-delivery-targets.md) calls for one behavioral core so both hosts can offer the same decision aids and guided first review.

## What Changes

- Summarize merge readiness for the reviewed revision with concrete blockers and unknowns. Read supported forge decisions without changing the request.
- Compare a baseline JUnit import with the reviewed commit's JUnit report. Show changed identities, states and scenario associations.
- Add a guided PR Review exercise using disposable sample data. Practice linking a testcase, inspecting the result and copying a summary.
- Open a requirement history from a canonical specification. Show matching active deltas, archived changes and scenario links.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `pr-review`: Merge readiness, baseline JUnit comparison and a guided exercise.
- `openspec-workbench`: Requirement history from canonical specifications.

## Impact

Shared Core builds the reports and owns provenance. The standalone app and native VS Code views use the same reports and existing repository access paths.

## Changelog

Affected deliveries include `openspec-ui-vscode`, `@openspec-ui/server` and `@openspec-ui/cli`.

- See merge blockers and compare baseline and current JUnit results in PR Review, with the commits and affected scenarios beside the evidence.
- Practice linking a testcase and copying a summary in the PR Review example.
- Open requirement history from Specs to find active proposals, archived changes and linked scenarios.
