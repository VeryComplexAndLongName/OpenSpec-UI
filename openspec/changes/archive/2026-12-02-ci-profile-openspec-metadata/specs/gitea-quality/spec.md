## ADDED Requirements

### Requirement: Lightweight CI metadata jobs

The Gitea quality workflow SHALL cap dependency review, authored changeset verification and final status checks at one CPU and one GiB of RAM with swap disabled. It SHALL preserve their conditions, dependencies and status names.

#### Scenario: Metadata verification runs

- **WHEN** one of the metadata jobs starts
- **THEN** its actual container limits permit the lightweight host admission profile
- **AND** it reports its existing CI result
