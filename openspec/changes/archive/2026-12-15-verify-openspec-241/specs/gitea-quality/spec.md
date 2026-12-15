## ADDED Requirements

### Requirement: Consistent upstream OpenSpec version in Quality

The Gitea Quality jobs that install the upstream OpenSpec CLI SHALL use one centrally pinned, exact CLI version.

#### Scenario: An ordinary quality run uses OpenSpec

- **WHEN** change validation, VS Code integration, or standalone browser checks install the OpenSpec CLI
- **THEN** each job installs the same pinned upstream version
- **AND** each job retains its existing verification and contribution to the required quality gate
