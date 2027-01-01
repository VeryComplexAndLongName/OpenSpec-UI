# gitea-quality Specification

## Purpose
Enforce complete product quality gates in Gitea and bound their shared executor resources before changes can merge.

## Requirements

### Requirement: Complete Gitea quality gates
Gitea SHALL run product typechecks, lint, unit tests, build, production package
smoke, independent dependency audit/review, OpenSpec validation, native VS Code
integration/VSIX packaging and browser/accessibility checks before a regular
change can merge. Version PRs SHALL run the version/build/package path instead
of the integration suites. Quality jobs SHALL contain no production secrets.

#### Scenario: A browser check fails
- **WHEN** quality passes but the browser job fails or is unexpectedly skipped
- **THEN** the aggregate required check refuses the change

#### Scenario: Version pull request
- **WHEN** the head branch is changeset-release/main
- **THEN** version/build/package and dependency checks are required
- **AND** skipped normal integration checks cannot substitute for that job

#### Scenario: Dependency review
- **WHEN** a changed dependency node has a high or critical advisory
- **THEN** the independent dependency review refuses the change
- **AND** an advisory service outage is explicitly reported as unknown

### Requirement: Shared executor budget
OpenSpec quality jobs SHALL join the host's bounded user.slice while retaining their existing per-job CPU and memory limits and host Docker socket prohibition.

#### Scenario: Runner policy omits the shared parent
- **WHEN** the runner config removes --cgroup-parent=user.slice
- **THEN** the runner policy check rejects the configuration

#### Scenario: Quality job starts on the shared host
- **WHEN** a quality job starts after the updated runner config is deployed
- **THEN** its processes belong to user.slice under the host CPU and memory ceilings

### Requirement: Lightweight CI metadata jobs

The Gitea quality workflow SHALL cap dependency review, authored changeset verification and final status checks at one CPU and one GiB of RAM with swap disabled. It SHALL preserve their conditions, dependencies and status names.

#### Scenario: Metadata verification runs

- **WHEN** one of the metadata jobs starts
- **THEN** its actual container limits permit the lightweight host admission profile
- **AND** it reports its existing CI result

### Requirement: Measured quality job bounds
The Gitea workflow SHALL cap dependency audit at one CPU and two GiB, OpenSpec validation at one CPU and three GiB, build and standalone browser jobs at two CPUs and four GiB, and extension integration at two CPUs and five GiB. All five jobs SHALL disable swap and preserve their existing verification.

#### Scenario: An ordinary quality run starts
- **WHEN** Gitea starts one of the bounded jobs
- **THEN** Docker enforces the job's declared CPU and memory limits
- **AND** the existing check still contributes its result to the required gate

### Requirement: Production audit uses the committed package lock
The standalone dependency audit job SHALL submit production dependency versions from the committed npm package lock. The job SHALL retain the existing advisory timeout, report handling and quality gate.

#### Scenario: An audit runs in a clean checkout
- **WHEN** the dependency audit runs without node_modules
- **THEN** it reads the package lock and evaluates production advisories

### Requirement: Short runner routing for two quality checks
The Gitea quality workflow SHALL route its production dependency audit and authored changeset verification to `ci-short`. Both checks SHALL retain their existing resource bounds and their place in the quality gate.

#### Scenario: An eligible short quality check is queued
- **WHEN** the quality workflow runs the production npm audit or authored changeset check
- **THEN** the job uses the existing short runner pool and contributes its result to the required quality gate

### Requirement: Consistent upstream OpenSpec version in Quality

The Gitea Quality jobs that install the upstream OpenSpec CLI SHALL use one centrally pinned, exact CLI version.

#### Scenario: An ordinary quality run uses OpenSpec

- **WHEN** change validation, VS Code integration, or standalone browser checks install the OpenSpec CLI
- **THEN** each job installs the same pinned upstream version
- **AND** each job retains its existing verification and contribution to the required quality gate

### Requirement: Shared Workbench check capacity

Build, dependency review, browser, extension, OpenSpec validation and the quality gate SHALL use `openspec-checks`. The internal runner SHALL advertise it alongside `openspec-ci` with the same pinned image. Both checks runners SHALL support the Playwright image. Release preparation and maintenance SHALL use `openspec-ci`. The read-only release history check SHALL use `ci-short`.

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
