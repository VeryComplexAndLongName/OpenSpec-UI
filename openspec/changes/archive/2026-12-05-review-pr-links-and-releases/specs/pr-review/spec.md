## ADDED Requirements

### Requirement: A public GitHub PR can be reviewed from a link

Both hosts SHALL accept a public GitHub pull request URL in a read-only review.
The result SHALL name the published head and base, show the available file
comparison and OpenSpec scenario evidence, and associate only checks of the
published commit. The input SHALL reach only the fixed GitHub public API.

#### Scenario: An available public pull request is opened

- **WHEN** a person chooses Open PR Review Link and pastes a public GitHub PR URL
- **THEN** Workbench displays a copyable, revision-qualified report without preparing a checkout

#### Scenario: The PR moved or evidence is incomplete

- **WHEN** revisions change during the read or GitHub omits evidence
- **THEN** Workbench rejects the moving comparison or marks the omitted evidence as incomplete
