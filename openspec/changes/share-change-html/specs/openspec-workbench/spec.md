## ADDED Requirements

### Requirement: Offline change brief

Workbench SHALL export the current planning documents as a self-contained HTML page.

#### Scenario: Share a draft

- **WHEN** an operator saves a brief
- **THEN** the page SHALL show the working proposal, optional design, delta specs and unanswered operator questions, identifying missing sections

#### Scenario: Open offline

- **WHEN** the recipient opens the page offline
- **THEN** the page SHALL render as a standalone document and treat repository content as text without network requests or executable markup

#### Scenario: Unsafe input

- **WHEN** a required input is unreadable, outside the change or exceeds the size limit
- **THEN** the action SHALL report the problem without saving partial content

### Requirement: Review possible specification drift

Workbench SHALL present the evidence for candidate requirements without modifying specifications.

#### Scenario: Review manual edits

- **WHEN** a reviewer selects the local diff or a commit
- **THEN** the report SHALL show candidate requirements with the changed file, line and matching declared scope

#### Scenario: Missing evidence

- **WHEN** no declaration matches the selected changes or the diff is incomplete
- **THEN** the report SHALL disclose the limitation and avoid asserting the specification is current

#### Scenario: Read-only review

- **WHEN** a report is generated
- **THEN** the system SHALL leave the working tree and Git history untouched
