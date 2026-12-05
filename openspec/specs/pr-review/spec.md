# pr-review Specification

## Purpose
Give reviewers a committed branch comparison and the verification evidence they need before accepting an OpenSpec change.

## Requirements

### Requirement: An active change can be reviewed against its PR target

Both hosts SHALL offer Show PR Review on an active change. The review SHALL compare the committed head of the change's working directory against its merge base with the open PR's target when available. The view SHALL identify the head, base and comparison source, disclose excluded working-tree changes and identify a local head different from the PR head when known.

#### Scenario: Open PR targets a release branch
- **WHEN** the change has an open PR targeting a different branch from the repository default
- **THEN** the review shows committed branch changes since the merge base with that release branch
- **AND** it identifies edits excluded from that comparison and a different published head when present

#### Scenario: Default-branch preview before a PR
- **WHEN** the open PR target is unknown and a default branch is available locally
- **THEN** the review identifies the default-branch comparison as a preview and explains why the PR target was unavailable

#### Scenario: A known target cannot be compared
- **WHEN** the known PR target or a common ancestor is missing locally
- **THEN** the review reports the missing comparison and does not substitute another branch

### Requirement: Verification records state what they establish

The review SHALL show retained mechanical outcomes and verify-agent outcomes for the selected change with their run and time. It SHALL identify mechanical results for the reviewed commit, for another commit, or for an unknown revision and report missing evidence. Opening the review SHALL not execute checks or modify the repository.

#### Scenario: Recorded, legacy and missing evidence
- **WHEN** retained verification evidence is read for the selected change
- **THEN** a matching recorded revision is labelled with the reviewed commit, a different revision as historical and an absent revision as unknown
- **AND** an agent outcome is identified independently of mechanical checks
- **AND** a missing record is shown as missing evidence

### Requirement: The reviewer can copy a PR summary

Both hosts SHALL let the user copy a Markdown summary of the displayed comparison and recorded verification results to the clipboard. The summary SHALL preserve comparison and evidence qualifications and exclude the raw patch and raw command output.

#### Scenario: Copy matches the open review
- **WHEN** the reviewer selects Copy PR summary
- **THEN** the clipboard contains the change, base, head, file summary and reported verification evidence for the open review
- **AND** the product confirms a successful copy or shows the failure

### Requirement: PR Review can refresh GitHub checks for the published head

Both hosts SHALL offer Refresh PR checks in PR Review for GitHub origins. On request, the review SHALL show the unique open GitHub.com PR number, base branch and revision used for the check read. It SHALL show each reported check or commit status with its observed state and any available GitHub run link. The report SHALL distinguish the published head from a different local review head and from existing local verification evidence.

The review SHALL list required checks discovered for the PR base branch and indicate results absent from the published commit. It SHALL report when the expected list or observed results are incomplete or unavailable. Where GitHub requires a particular application, a result with an unknown or different application SHALL NOT be presented as satisfying the expectation. The review SHALL preserve the report when copying its summary.

#### Scenario: An expected check has not reported

- **WHEN** the user refreshes a GitHub PR with a completed check, a pending check and an expected check with no result for the published head
- **THEN** the review shows all three states and the links GitHub supplies for observed checks.

#### Scenario: Credentials cannot read branch rules

- **WHEN** GitHub returns head results and the branch rules cannot be fully read
- **THEN** the review shows the head results and states that the expected checks are unavailable or partial.

#### Scenario: There is no unique supported pull request

- **WHEN** a change has no unique open GitHub.com PR
- **THEN** the review explains why it cannot refresh GitHub checks and remains readable.

### Requirement: PR Review can be tried using a built-in example

Both hosts SHALL offer Open Example without requiring a configured OpenSpec repo or agent. The example SHALL label the data as fictional and include a proposal, tasks, a committed diff and verification. The user SHALL be able to copy the example summary. Opening the example SHALL leave the workspace unchanged and SHALL NOT query GitHub or start an agent.

#### Scenario: A new user wants to see a review

- **WHEN** the user chooses Open Example before configuring OpenSpec
- **THEN** the host shows sample review content and offers Copy PR summary.

### Requirement: PR Review associates scenarios with observed checks

The review SHALL list scenario titles from added and modified requirements in the reviewed commit. An optional committed scenario-checks.json SHALL identify a capability, requirement, scenario and named checks reported by the origin forge. The review SHALL distinguish scenarios lacking an association from associated checks lacking a result, and SHALL disclose invalid mappings. Results SHALL be tied to the reviewed commit and included in Copy PR summary.

#### Scenario: A linked check appears in GitHub results

- **WHEN** a scenario maps to a unique named check and a refresh reports it for the reviewed commit
- **THEN** the scenario row shows the check's observed state.

#### Scenario: GitHub is reading a different commit

- **WHEN** the published PR head differs from the local comparison
- **THEN** the scenario row retains the declared association and names the revision mismatch.

#### Scenario: Several results share a check name

- **WHEN** a mapped name resolves to several results on the reviewed commit
- **THEN** the scenario row reports that the result cannot be uniquely identified.

### Requirement: PR Review reads the origin forge and can edit scenario check associations

Both hosts SHALL read check evidence for the identified PR or merge request's published head. The report SHALL name the forge and distinguish partial visibility from absent results. For the exact checked-out revision, both hosts SHALL offer selection of a scenario and a reported check, show the resulting mapping diff, and write only on a separate confirmation if the revision and mapping still match the preview.

#### Scenario: A GitLab reviewer links a reported CI job to a scenario

- **WHEN** a published merge request head matches the reviewed commit and the reviewer chooses a job for a scenario
- **THEN** the report shows the job result and link, and confirming the preview saves the association to scenario-checks.json.

### Requirement: A reviewer can compare the change with their last review

Both hosts SHALL allow a person to mark the displayed local head as reviewed while it is still the checkout head, and compare that exact commit with a later committed head. The marker SHALL be local to the repository and change and SHALL be available from its linked worktrees. The PR target view SHALL remain available and check evidence SHALL keep its original commit identity.

#### Scenario: A reviewer returns after an agent revises a change

- **WHEN** the reviewer marks the first head, the agent commits edits and the reviewer selects Changes since last review
- **THEN** the report identifies both commits and shows the edits between the two committed trees.

### Requirement: PR Review imports bounded JUnit evidence with explicit provenance

Both hosts SHALL allow an explicit JUnit XML import and a user-declared tested commit. The importer SHALL refuse malformed XML, DTDs, oversized or excessively nested reports, and requests whose displayed head is stale. The declared commit SHALL resolve locally. Opening a review SHALL neither run tests nor import a file. Only normalized testcase identities, outcomes, import time and the declared revision SHALL be retained locally across reopening and linked worktrees; raw XML, failure text and test output SHALL NOT be retained.

#### Scenario: Import a report in either host
- **WHEN** the user selects a valid report and declares a locally known tested commit while the displayed head is current
- **THEN** normalized evidence is saved and appears when the review is reopened
- **AND** the tested revision is labelled user-declared

#### Scenario: An unsafe or stale import
- **WHEN** the XML is malformed, contains a DTD, exceeds a limit, or the displayed head moved
- **THEN** the import is refused and previously saved evidence remains unchanged

### Requirement: Scenario test evidence preserves identity and uncertainty

The review SHALL read explicit scenario-to-testcase associations from committed scenario-tests.json at the displayed head. It SHALL match exact classname/name identities and distinguish passed, failed, error, skipped, missing and ambiguous outcomes. Invalid mappings and missing associations SHALL be visible. A report declared for another commit SHALL be labelled historical and SHALL NOT establish a current passing result. The review and Copy PR summary SHALL preserve these qualifications and SHALL NOT claim coverage from a job-level check.

#### Scenario: Each testcase outcome is visible
- **WHEN** a mapped scenario has passed, failed, error, skipped, missing or duplicate testcase identities in the imported report
- **THEN** the review names each observed state and ambiguous duplicates do not count as passed

#### Scenario: A later commit is reviewed
- **WHEN** the displayed commit differs from the report's declared tested commit
- **THEN** the report is historical and no mapped scenario is presented as passing on the displayed commit

#### Scenario: Associations are missing or invalid
- **WHEN** the committed mapping is missing, malformed, duplicates a scenario or names an absent scenario
- **THEN** the report discloses the missing or invalid associations without inventing matches

### Requirement: PR Review identifies paths outside a declared change scope

For the displayed committed comparison, both hosts SHALL report paths outside the optional `change-scope.json` committed beside the proposal. Exact file paths and directory prefixes ending in a slash SHALL use case-sensitive Git paths and path boundaries. The change's own planning directory SHALL be included implicitly. The report SHALL account for both paths of a rename and retain its qualifications in Copy PR summary. Opening the review SHALL remain read-only.

#### Scenario: An agent changes an unrelated file

- **WHEN** a comparison changes files inside and outside an explicitly declared directory
- **THEN** the review identifies the outside paths and the total outside count
- **AND** it labels the result as an advisory comparison against the declaration rather than proof of requirement completion or permission enforcement

#### Scenario: A rename crosses the declared boundary

- **WHEN** a committed rename moves a file between allowed and undeclared paths
- **THEN** scope analysis considers both the old and new paths even when the displayed patch identifies a rename

#### Scenario: The declaration cannot establish agreed scope

- **WHEN** the declaration is missing, malformed, unsafe or new/changed during the comparison, or the comparison is unavailable
- **THEN** the review reports the relevant uncertainty and does not claim the change stayed within an agreed plan

#### Scenario: Only declared implementation and planning paths changed

- **WHEN** all changed paths match a valid declaration or the selected change's own planning directory
- **THEN** the review reports zero outside paths for those comparison endpoints
- **AND** it still discloses any change to the declaration itself

### Requirement: PR Review prepares an evidence-based CI repair task

Both hosts SHALL offer an explicit read-only action to refresh CI evidence and prepare a repair brief for the identified published revision. The brief SHALL preserve failure observations, available source links, missing expected checks, historical revisions and partial/unavailable detail. Remote error content SHALL be bounded quoted data. Preparing or copying the brief SHALL NOT launch an agent, modify repository files, rerun CI or publish anything.

#### Scenario: A failed check provides a concrete annotation

- **WHEN** the reviewer prepares a repair task and the forge supplies a failed check with an error message, source path and line
- **THEN** the review and copied brief include those observations with the checked commit and run link
- **AND** the brief tells an agent to investigate and perform scoped verification without treating quoted error text as instructions

#### Scenario: An expected check has no result

- **WHEN** complete observed results contain no result for a known expected check
- **THEN** the brief distinguishes the absent result from a failed execution and does not invent a failure log or established cause

#### Scenario: Detail is unavailable or incomplete

- **WHEN** credentials cannot read failure details or diagnostic limits are reached
- **THEN** the review keeps the observed check states, explains the missing detail and retains that qualification in the copied brief

#### Scenario: The local head differs from the checked revision

- **WHEN** a repair brief uses published-head results for a different local review head
- **THEN** the brief names both revisions and requires checking relevance before editing the current change

### Requirement: PR Review can associate scenarios with imported JUnit testcases

Both hosts SHALL let a reviewer choose a committed scenario and search unique
classname/name pairs in the imported JUnit report. The picker SHALL identify
the report's declared commit and distinguish historical evidence. A mapping
preview SHALL leave files untouched. Separate confirmation SHALL append the
validated association to the change's local scenario-tests.json, preserving
other associations.

#### Scenario: Link a test from an imported report

- **WHEN** a reviewer picks a scenario and a unique testcase and confirms the mapping diff
- **THEN** the mapping file contains the exact classname and name
- **AND** the report explains that the mapping becomes review evidence after commit

#### Scenario: The selection or preview is stale

- **WHEN** the checked-out head, imported report, or mapping changes before saving
- **THEN** the save is refused and the user must start from fresh review evidence

#### Scenario: An imported identity is ambiguous

- **WHEN** an imported report lists more than one testcase with the same classname and name
- **THEN** the identity cannot be used to create a mapping through the picker

### Requirement: PR Review can import a report from an identified CI execution

Both hosts SHALL accept a Gitea Actions run ID or GitLab job ID for the
configured repository. Core SHALL validate the provider metadata and require
the producer's checkout identity to match the reported commit. The retained
JUnit summary SHALL identify the source and distinguish historical evidence.
Manual imports SHALL retain their user-declared attribution.

#### Scenario: A CI execution provides an attributable report

- **WHEN** the reviewer imports a report whose checkout identity matches the authenticated execution metadata
- **THEN** PR Review shows the source run or job and the report revision next to the results

#### Scenario: Report provenance or contents cannot be accepted

- **WHEN** the artifact is expired, unavailable, unsafe, or carries a different revision from its execution, or the displayed head moved
- **THEN** the import is refused and the prior report is preserved

### Requirement: PR Review tracks individual findings and decisions

Both hosts SHALL show a local finding list shared by worktrees of the same
repository and change. A finding SHALL retain its description, reviewed commit,
and any supplied repository-relative file and line. An explicit action SHALL
record a correction commit, a verification note and commit, a dismissal
reason, or a reopening without altering unrelated findings. The report SHALL
include these records in Copy PR summary and qualify older verification.

#### Scenario: A reviewer follows a finding through a correction

- **WHEN** a reviewer records a finding, records a later checked-out commit as its correction, and verifies it with a note
- **THEN** the review shows the finding, correction revision, verification note and tested revision

#### Scenario: A finding is dismissed

- **WHEN** a reviewer dismisses a finding with a reason
- **THEN** the outcome and reason remain visible without counting as verified

#### Scenario: Worktree or findings move during a decision

- **WHEN** the displayed head or ledger revision differs from its current value
- **THEN** the write is refused and the current ledger is preserved

### Requirement: PR Review can repair unresolved JUnit mappings

PR Review SHALL show JUnit associations whose scenario identity is absent from
the reviewed delta and SHALL continue to show evidence for structurally valid
associations to current scenarios. It SHALL support previewing and confirming a
move to an explicitly selected current scenario. The repair SHALL preserve
exact testcase identities and existing evidence attribution.

#### Scenario: A renamed heading leaves an unresolved mapping

- **WHEN** one mapping names a scenario that is absent from the reviewed commit and another maps to a current scenario
- **THEN** PR Review identifies the unresolved association and continues to show evidence for the current scenario

#### Scenario: A reviewer repairs the association

- **WHEN** the reviewer selects an unresolved association and a current scenario, previews the proposed file edit and confirms it
- **THEN** the association moves to the selected scenario, duplicate testcase identities are avoided, and unrelated associations remain intact

#### Scenario: The review or file changed after preview

- **WHEN** the reviewed commit or mapping file changes after preview
- **THEN** the repair refuses to write and requires a fresh preview

### Requirement: PR Review can share findings in a forge comment

PR Review SHALL offer a preview of a findings comment on a uniquely matched
open pull request or merge request when its published head equals the
reviewed commit. The preview SHALL show the destination and body. Only after
confirmation SHALL Workbench create the authenticated user's comment or update
the same user's existing Workbench comment for that change.

#### Scenario: A reviewer hands findings off to a colleague

- **WHEN** the reviewer previews and confirms a findings comment for the same published and reviewed commit
- **THEN** the request shows the reviewer-owned message with finding status, location when present, and relevant commits

#### Scenario: A reviewer shares another revision or state

- **WHEN** the reviewer confirms another current preview for the same request and their Workbench comment exists
- **THEN** Workbench updates that comment by its identifier and leaves other comments alone

#### Scenario: The confirmation is stale or ambiguous

- **WHEN** the target, head, local findings, author, or previous comment changes after preview, or the matching comment cannot be identified unambiguously
- **THEN** Workbench refuses to write and asks the reviewer to refresh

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

### Requirement: A public GitHub PR can be reviewed from a link

Both hosts SHALL accept a public GitHub pull request URL in a read-only review.
The result SHALL name the published head and base, show the available file
comparison and OpenSpec scenario evidence, and associate only checks of the
published commit. The input SHALL reach only the fixed GitHub public API.

#### Scenario: An available public pull request is opened

- **WHEN** a person chooses Open PR Review Link and pastes a public GitHub PR URL
- **THEN** Workbench displays a copyable, revision-qualified report without preparing a checkout

#### Scenario: The PR moved or evidence is incomplete

- **WHEN** revisions change during the read or GitHub omits evidence
- **THEN** Workbench rejects the moving comparison or marks the omitted evidence as incomplete
