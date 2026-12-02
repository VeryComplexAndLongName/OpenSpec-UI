## ADDED Requirements

### Requirement: Short runner routing for two quality checks
The Gitea quality workflow SHALL route its production dependency audit and authored changeset verification to `ci-short`. Both checks SHALL retain their existing resource bounds and their place in the quality gate.

#### Scenario: An eligible short quality check is queued
- **WHEN** the quality workflow runs the production npm audit or authored changeset check
- **THEN** the job uses the existing short runner pool and contributes its result to the required quality gate
