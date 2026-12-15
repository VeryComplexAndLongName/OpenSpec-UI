## ADDED Requirements

### Requirement: Current OpenSpec planning checkout

Workbench SHALL display the OpenSpec CLI's resolved planning root in the OpenSpec Locations view in both hosts. Workbench SHALL distinguish dedicated and shared Store checkouts. It SHALL preserve the Store and Workset catalog actions when the planning root cannot be resolved.

#### Scenario: A code worktree has a dedicated Store checkout

- **WHEN** the current workspace has a dedicated binding separate from the registered Store checkout
- **THEN** the current planning location identifies the Store and displays the actual dedicated checkout path
- **AND** the registered Store path remains identifiable in its own list

#### Scenario: A code worktree requires an unavailable binding

- **WHEN** OpenSpec cannot resolve the current planning root
- **THEN** the view shows an unavailable planning location and the available diagnosis
- **AND** it does not treat the registered checkout as the current planning location

#### Scenario: The workspace uses the repository or a shared Store

- **WHEN** OpenSpec resolves the workspace to its own planning root or a shared Store checkout
- **THEN** the view displays the resolved path with the appropriate location type
