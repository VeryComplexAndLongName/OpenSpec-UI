## ADDED Requirements

### Requirement: Shared Workbench check capacity

The build and dependency review SHALL use the shared `openspec-checks` label. The internal runner SHALL advertise it alongside `openspec-ci` with the same pinned image. Release and maintenance workflows SHALL retain their dedicated runner.

#### Scenario: An eligible Workbench check enters the queue

- **WHEN** the build or dependency review is scheduled
- **THEN** either registered checks runner can execute it under the existing job limits
- **AND** release and maintenance jobs remain on their dedicated label
