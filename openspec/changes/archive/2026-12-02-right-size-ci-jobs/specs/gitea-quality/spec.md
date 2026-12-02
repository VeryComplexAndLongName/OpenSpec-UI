## ADDED Requirements

### Requirement: Measured quality job bounds
The Gitea workflow SHALL cap dependency audit at one CPU and two GiB, OpenSpec validation at one CPU and three GiB, build and standalone browser jobs at two CPUs and four GiB, and extension integration at two CPUs and five GiB. All five jobs SHALL disable swap and preserve their existing verification.

#### Scenario: An ordinary quality run starts
- **WHEN** Gitea starts one of the bounded jobs
- **THEN** Docker enforces the job's declared CPU and memory limits
- **AND** the existing check still contributes its result to the required gate
