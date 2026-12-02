## ADDED Requirements

### Requirement: Specs can show exact requirement history

Workbench SHALL let users select a canonical requirement and see matching active and archived deltas, scenario references and available Git history evidence.

#### Scenario: An active change modifies the selected requirement

- **WHEN** the user opens a requirement from its canonical capability
- **THEN** the history identifies the matching change and source file
- **AND** requirements with the same title in other capabilities are excluded

#### Scenario: The available history is limited

- **WHEN** Workbench cannot inspect all matching sources
- **THEN** it discloses the limit rather than presenting the matches as exhaustive
