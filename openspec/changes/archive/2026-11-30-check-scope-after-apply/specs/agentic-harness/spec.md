## ADDED Requirements

### Requirement: Pipeline reports changes outside declared scope after Apply

When a Pipeline Apply stage completes and the change has a committed
`change-scope.json` at the start of Apply, the Harness SHALL report which paths
observed by its Apply checkpoint fall outside that declaration before the next
stage or interstage checkpoint. It SHALL use the PR Review
scope schema and path matching, including the change's own planning directory.
The comparison SHALL be advisory and SHALL qualify the checkpoint's coverage.
An invalid declaration or unavailable checkpoint SHALL be reported as
unavailable.

#### Scenario: Apply changed an out-of-scope file

- **WHEN** the starting commit declares `src/auth/` and Apply adds `deploy/deploy.sh`
- **THEN** the run timeline names `deploy/deploy.sh` before Verify starts and Apply follows the existing progression and review rules

#### Scenario: A dirty file predates Apply

- **WHEN** a file outside scope is already modified and its observed contents are unchanged during Apply
- **THEN** the report excludes it from the out-of-scope paths for that stage

#### Scenario: Apply edits the declaration or the checkpoint is incomplete

- **WHEN** Apply changes the scope declaration or a configured checkpoint limit excludes a path
- **THEN** matching uses the declaration at the start of Apply and the report qualifies the available evidence without counting an unobserved path as verified

#### Scenario: The change has no committed declaration

- **WHEN** the starting commit omits `change-scope.json`
- **THEN** Apply continues without a scope report
