## ADDED Requirements

### Requirement: PR Review explains merge readiness for the reviewed commit

Workbench SHALL distinguish a reported forge blocker, a local review blocker and an unavailable signal. It SHALL read the published head and checks without merging or changing the request.

#### Scenario: The local commit differs from the published head

- **WHEN** a refresh reads checks for a different commit than the current review
- **THEN** the report shows the mismatch and does not present those checks as passing the reviewed commit

#### Scenario: Rules or approvals cannot be observed

- **WHEN** provider information about required checks or approvals is incomplete
- **THEN** the report states which evidence is unknown and still shows the blockers it can establish

### Requirement: PR Review compares target and reviewed JUnit reports

Workbench SHALL store baseline evidence separately from existing JUnit evidence and SHALL compare exact testcase identities at the current target and reviewed revisions.

#### Scenario: A testcase changed state

- **WHEN** valid baseline and current snapshots match the compared commits
- **THEN** the review shows each observed changed identity, both outcomes and committed scenario associations where present

#### Scenario: A report is incomplete or stale

- **WHEN** an identity repeats, is absent from one report, or a tested revision differs from the comparison
- **THEN** Workbench distinguishes the evidence limit from a pass or failure

### Requirement: The PR Review example offers a guided JUnit exercise

Workbench SHALL let a user associate a sample scenario with a sample testcase and copy the resulting example summary without using their repository or forge.

#### Scenario: A user completes the exercise

- **WHEN** the user links a testcase in the example
- **THEN** the example shows its observed result and includes the link in the copyable summary
- **AND** the exercise does not modify the operator's repository or publish anything
