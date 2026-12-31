## ADDED Requirements

### Requirement: Checked release preparation follows main Quality

Gitea SHALL start the serialized release producer after successful main push Quality. It SHALL retain hourly reconciliation and manual dispatch on main. The producer SHALL independently verify the current revision, completed checks and approved artifacts before publishing.

#### Scenario: Main passes Quality

- **WHEN** a main push completes Quality successfully
- **THEN** the producer checks the current main revision without waiting for the timer

#### Scenario: A different event completes

- **WHEN** Quality fails or originates from a pull request or manual dispatch
- **THEN** that event does not authorize release preparation

#### Scenario: Recovery is needed

- **WHEN** a notification is missed or preparation needs a retry
- **THEN** the hourly or manual run uses the same verification and checkpoint
