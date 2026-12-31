## MODIFIED Requirements

### Requirement: Shared Workbench check capacity

The build, dependency review, standalone browser, extension integration, OpenSpec validation and aggregate quality gate SHALL use the shared `openspec-checks` label. The internal runner SHALL advertise it alongside `openspec-ci` with the same pinned image. Both checks runners SHALL support the Playwright image required by the browser and extension jobs. Release and maintenance workflows SHALL retain their dedicated runner.

#### Scenario: An eligible Workbench check enters the queue

- **WHEN** a shared check is scheduled
- **THEN** either registered checks runner can execute it under the existing job limits
- **AND** release and maintenance jobs remain on their dedicated label

#### Scenario: A prerequisite fails

- **WHEN** a required check fails or is skipped
- **THEN** the aggregate gate still runs and rejects the result
