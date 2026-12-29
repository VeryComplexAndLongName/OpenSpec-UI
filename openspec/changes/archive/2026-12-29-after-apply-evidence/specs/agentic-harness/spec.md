## ADDED Requirements

### Requirement: Scenario evidence after Apply

Pipeline SHALL distinguish gaps from current test observations before the next stage.

#### Scenario: Missing evidence

- **WHEN** Apply completes with added or modified scenarios
- **THEN** Pipeline SHALL show missing links, missing reports, absent or ambiguous test identities and non-passing results separately and let the operator copy follow-up tasks

#### Scenario: Historical observations

- **WHEN** the tested revision differs from HEAD or the worktree is dirty
- **THEN** the report SHALL identify the tested revision and exclude historical results from current passes

#### Scenario: Unavailable input

- **WHEN** the declaration or saved evidence cannot be read safely
- **THEN** the report SHALL explain the limitation without stopping the chain or asserting coverage
