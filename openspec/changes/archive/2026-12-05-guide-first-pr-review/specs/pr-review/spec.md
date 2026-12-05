## ADDED Requirements

### Requirement: The PR Review example offers a short first review and voluntary feedback

Both hosts SHALL offer the sample through Try PR Review and describe the task
of locating a scenario without a linked check, associating its sample
testcase, and copying the PR summary. After a successful sample summary
copy, both hosts SHALL offer an optional feedback draft with one question
about barriers to using PR Review on a real pull request. The draft SHALL
use only fixed prompt text and SHALL open only by explicit user action.

#### Scenario: A person completes the first review

- **WHEN** the person copies the example's summary
- **THEN** Workbench confirms the copy and offers the optional feedback question
- **AND** opening the draft only includes the fixed title and prompt

#### Scenario: A copy attempt fails or the user dismisses the invitation

- **WHEN** a sample summary copy fails or the person leaves without opening the draft
- **THEN** Workbench does not open a feedback destination
- **AND** the exercise remains confined to sample data
