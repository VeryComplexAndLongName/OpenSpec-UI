## MODIFIED Requirements

### Requirement: Shared Workbench check capacity

The build, dependency review, standalone browser, extension integration, OpenSpec validation and aggregate quality gate SHALL use the shared `openspec-checks` label. The internal runner SHALL advertise it alongside `openspec-ci` with the same pinned image. Both checks runners SHALL support the Playwright image required by the browser and extension jobs. Release preparation and maintenance jobs SHALL retain their dedicated runner. Only the read-only scheduled release history check SHALL use `ci-short`.

#### Scenario: An eligible Workbench check enters the queue

- **WHEN** a shared check is scheduled
- **THEN** either registered checks runner can execute it under the existing job limits
- **AND** release preparation and maintenance jobs remain on their dedicated label

#### Scenario: A prerequisite fails

- **WHEN** a required check fails or is skipped
- **THEN** the aggregate gate still runs and rejects the result

### Requirement: Checked release preparation follows main Quality

Gitea SHALL start the serialized release producer after successful main push Quality. It SHALL reconcile every two hours and retain manual dispatch on main. The producer SHALL independently verify the current revision, completed checks and approved artifacts before publishing.

#### Scenario: Main passes Quality

- **WHEN** a main push completes Quality successfully
- **THEN** the producer checks the current main revision without waiting for the timer

#### Scenario: A different event completes

- **WHEN** Quality fails or originates from a pull request or manual dispatch
- **THEN** that event does not authorize release preparation

#### Scenario: The commit already has a producer attempt

- **WHEN** the timer finds a producer queued, running or already attempted for the exact main commit
- **THEN** it skips preparation even if the earlier attempt failed

#### Scenario: Recovery is needed

- **WHEN** the timer finds successful main push Quality and no producer attempt for that commit
- **THEN** preparation uses the same verification and checkpoint

#### Scenario: History cannot be verified

- **WHEN** the timer cannot establish the current commit or its complete run history
- **THEN** the producer does not start

#### Scenario: Manual retry

- **WHEN** an operator dispatches a retry on main
- **THEN** the producer can run with the same verification and checkpoint despite a prior attempt
