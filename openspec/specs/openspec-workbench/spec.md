# openspec-workbench Specification

## Purpose

Define integrated OpenSpec workspace navigation, lifecycle control, native VS
Code AI workflows, process visibility, and conflict-safe rollback.

## Requirements

### Requirement: Workbench exposes the complete OpenSpec workspace

The system SHALL provide hierarchical navigation to configuration, active and
archived changes, canonical specs, and the artifacts of each change without
requiring users to locate files manually. When the Processes dashboard opens
from VS Code, it SHALL initialize its workspace and change paths from the
current host context and SHALL use VS Code semantic theme colors.

A change's artifacts SHALL be the ones its OpenSpec schema declares, in the
order the schema declares them.
- **Which schema.** The system SHALL resolve the change's schema as the
  OpenSpec CLI does: the `schema` of the change's `.openspec.yaml`, then of
  `openspec/config.yaml`, and otherwise `spec-driven`.
- **Where the schema file is read from.** The project's
  `openspec/schemas/<name>/schema.yaml`, then the user's OpenSpec schema
  directory, then the built-in `spec-driven`.
- **Which files.** An artifact's files SHALL be the ones its `generates` path
  or glob matches inside the change's own directory. A file outside that
  directory SHALL NOT be listed, whether a `generates` value reaches it
  through `..` or a link inside the change points to it. A declared
  single-file artifact inside the change with no file SHALL be listed as
  missing.
- **Delta specs.** A delta spec SHALL be found at any depth under the change's
  `specs/` directory, and named by its capability path under `specs/`.
- **Labels.** An artifact other than proposal, design, tasks and the delta
  specs SHALL be labelled from its id. A word of the id that is a known term
  SHALL be written as that term is usually written. A file a glob matched that
  is not a delta spec SHALL be labelled with its artifact's label and its path
  under the glob's fixed folder.
- **Files archive does not apply.** A listed file under the change's `specs/`
  directory that is not a delta spec SHALL be shown as not applied on archive.
- **No CLI process.** Discovering a change's artifacts SHALL NOT start the
  OpenSpec CLI.

When the change's schema cannot be read, because it is not found, its file
does not parse, or it declares no artifacts, the system SHALL list the
built-in `spec-driven` artifacts and SHALL say why.

#### Scenario: User expands an active change

- **WHEN** the user expands a change that uses the `spec-driven` schema in the
  Workbench
- **THEN** proposal, design, tasks, and delta specs are shown
- **AND** selecting an artifact opens it in a native VS Code editor

#### Scenario: A delta spec inside an area folder

- **WHEN** a change's delta spec is at `specs/web/dashboard-foundation/spec.md`
- **THEN** that delta spec is shown as present and named
  `web/dashboard-foundation`
- **AND** no delta spec named `web` is shown as missing

#### Scenario: A custom schema declares another artifact

- **WHEN** a change uses a project schema that declares an `adr` artifact
  generating `adr.md`, and the change has `adr.md`
- **THEN** the ADR is shown among the change's artifacts, in the position the
  schema declares it
- **AND** the proposal, design, tasks, and delta specs the schema also declares
  are shown as before

#### Scenario: A compound id is a known term

- **WHEN** a change uses a schema that declares an `asyncapi` artifact
  generating `asyncapi.yaml`
- **THEN** that artifact is labelled AsyncAPI

#### Scenario: A spec file outside a capability folder

- **WHEN** a change uses a schema whose `specs` artifact generates
  `specs/**/*.md`, and the change has `specs/landing-page.md` and
  `specs/checkout/spec.md`
- **THEN** `specs/landing-page.md` is labelled "Specs: landing-page.md" and
  shown as not applied on archive
- **AND** `checkout` is shown as a delta spec, not marked

#### Scenario: A schema declares files outside the change

- **WHEN** a change uses a schema whose `adr` artifact generates
  `../../../adr/*.md`, and the repository's `adr/` holds decision records
- **THEN** none of those records is shown among the change's artifacts
- **AND** the change's artifacts inside its own directory are shown as before

#### Scenario: A declared artifact has no file yet

- **WHEN** a change's schema declares `design.md` and the change has none
- **THEN** Design is shown as missing

#### Scenario: The change's schema cannot be read

- **WHEN** a change names a schema that is found in neither the project, the
  user schema directory, nor the built-in schemas
- **THEN** the change's `spec-driven` artifacts are shown
- **AND** the change says that its schema was not found, and names it

#### Scenario: A collection does not exist

- **WHEN** archive or canonical specs have not been created
- **THEN** the view explains why it is empty
- **AND** offers an applicable lifecycle or documentation action

#### Scenario: User opens the Processes dashboard from Changes

- **WHEN** the user invokes Open Dashboard from the Changes view title
- **THEN** Workspace root contains the active VS Code workspace path
- **AND** Change directory contains that workspace's `openspec/changes` path

#### Scenario: Existing dashboard receives new context

- **WHEN** the dashboard is already open and is revealed for another change
- **THEN** its workspace and change-directory fields update to the supplied host
  context
- **AND** stale local-storage values do not override the host context

#### Scenario: VS Code color theme changes

- **WHEN** VS Code renders the dashboard in a light, dark, high-contrast, or
  custom color theme
- **THEN** dashboard surfaces, text, controls, borders, and focus indicators use
  VS Code semantic theme variables
- **AND** the standalone browser palette is unchanged

### Requirement: Users control the complete change lifecycle

The system SHALL support create, edit, validate, archive, unarchive, and guarded
delete workflows while keeping OpenSpec and repository files as the source of
truth.

#### Scenario: User archives a valid completed change

- **WHEN** the user previews and confirms archive
- **THEN** core invokes the deterministic OpenSpec archive operation
- **AND** active, archived, and canonical spec views refresh

#### Scenario: User requests a destructive operation

- **WHEN** the user requests delete, unarchive, or rollback
- **THEN** the Workbench shows the affected paths or diff
- **AND** no mutation occurs without explicit confirmation

### Requirement: Workbench visualizes concurrent processes

The Workbench SHALL visualize queued, running, completed, failed, cancelled,
interrupted, and rolled-back processes with operation, target change, progress,
and result details. It SHALL permit concurrent read-only operations but SHALL
serialize all workspace mutations until independent filesystem isolation is
available.

#### Scenario: Independent changes run concurrently

- **WHEN** a mutating operation is active for one change
- **AND** read-only operations are requested for independent changes
- **THEN** the read-only operations may execute concurrently
- **AND** each process is displayed independently

#### Scenario: Conflicting mutation is requested

- **WHEN** one mutating process is active and another mutation is requested for
  the same workspace
- **THEN** the second process is shown as queued
- **AND** it starts only after the active mutation reaches a terminal state

#### Scenario: Process history is restored

- **WHEN** the Workbench host reloads
- **THEN** persisted terminal processes remain visible
- **AND** unfinished processes are shown as interrupted rather than running

### Requirement: AI workflows use explicit native VS Code Chat integration

The system SHALL register an OpenSpec Chat participant for plan, implement, and
review workflows, while direct OpenSpec commands remain available without AI.

#### Scenario: User starts implementation from Chat

- **WHEN** the user explicitly invokes the OpenSpec participant for a change
- **THEN** VS Code controls model selection and authorization
- **AND** the Workbench provides bounded repository context and typed actions
- **AND** repository content cannot grant additional tool or path permissions

#### Scenario: No language model is available

- **WHEN** the user invokes an AI workflow without an available model
- **THEN** deterministic lifecycle commands continue to work
- **AND** the Workbench presents a clear fallback instruction

### Requirement: Mutating runs support scoped rollback

Before an AI-assisted mutation, the Workbench SHALL create a bounded checkpoint
that preserves pre-run user state and records any omitted rollback coverage.
After completion or interruption, the Workbench SHALL calculate the run delta
and offer review and explicit rollback. Rollback SHALL restore only run-owned
changes and SHALL refuse to overwrite later conflicting edits.

#### Scenario: User rolls back an uncontested run

- **WHEN** affected files still match their post-run fingerprints
- **AND** the user reviews and confirms the affected file list
- **THEN** files are restored to their pre-run state
- **AND** the process is marked rolled back

#### Scenario: A file changed after the run

- **WHEN** an affected file no longer matches its post-run fingerprint
- **THEN** rollback refuses to overwrite it
- **AND** identifies the conflicting file for manual resolution

#### Scenario: Checkpoint coverage is partial

- **WHEN** files are omitted because of checkpoint limits or excluded directory
  policy
- **THEN** the process details identify that rollback coverage is partial
- **AND** the omitted paths or directory classes are available for inspection

#### Scenario: Interrupted run is rolled back after reload

- **WHEN** an implementation run is restored as interrupted with a finalized
  delta
- **AND** no affected file changed after recovery finalization
- **THEN** the user can explicitly restore the pre-run state

### Requirement: A change's task record states what has actually been done

A change's task record SHALL reflect the state of the repository. Work
that has shipped SHALL be recorded as done, and work that has not SHALL
NOT be.

A verification item SHALL be recorded as done only after it has been
carried out, never in the same act as the work it verifies.

Where an item can only be carried out by a person, it SHALL remain open
until that person has carried it out, and SHALL NOT be inferred from
related evidence.

Where an item is marked as requiring a person or as delegated to an
agent, the evidence closing it SHALL be written in the lines under the
item, which is where the rule that closes the item reads. An item whose
evidence is written only on its own checkbox line SHALL be treated as
recording nothing, because an item's own text already states what it
obliges and nothing distinguishes that text from evidence appended to
it.

#### Scenario: Work has shipped

- **WHEN** a change's implementation is present in the default branch
- **THEN** its task record shows that work as done

#### Scenario: A verification item has not been run

- **WHEN** a verification item's checks have not been carried out
- **THEN** it remains open, whatever the state of the work it verifies

#### Scenario: An item only a person can carry out

- **WHEN** an item is marked as requiring a person
- **THEN** it stays open until that person reports it done, and passing
  automated checks do not close it

#### Scenario: Partial evidence for a verification item

- **WHEN** part of what an item claims has been observed and part has not
- **THEN** the item stays open, rather than being closed on the observed
  part

#### Scenario: Evidence written on the checkbox line alone

- **WHEN** a delegated or human-only item is ticked and its evidence is
  written on the checkbox line, with nothing in the lines under it
- **THEN** the item counts as recording nothing, and the change owes it
  and is not archived, until the evidence is written under the item

### Requirement: A refused archive states the reason the tool gave

Where archiving a change is refused, the reason SHALL be reported as the
underlying tool stated it — naming the requirement or scenario at fault
where the tool named one.

The tool refuses precisely, and the refusal is the information a person
needs in order to act: which requirement drifted, which scenario would
have been dropped. Reporting only that the archive did not happen sends
the reader to run the command themselves to learn what the system already
knows.

Where the refusal carries more than one problem, all of them SHALL be
reported. Reporting the first sends the reader back round the loop for
the second.

Where no reason can be recovered, the report SHALL say that, rather than
presenting a runtime warning or an unparsed payload as the explanation.

#### Scenario: A stale spec delta is refused

- **WHEN** archiving is refused because a modified block no longer
  matches the specification
- **THEN** the reported reason names the requirement or scenario at fault

#### Scenario: Several problems at once

- **WHEN** a refusal carries more than one error
- **THEN** every one of them is reported

#### Scenario: Nothing usable was produced

- **WHEN** archiving fails with no recoverable reason
- **THEN** the report says no reason was given, rather than showing
  unrelated output as one

#### Scenario: Archiving succeeds

- **WHEN** a change archives normally
- **THEN** nothing about this reporting changes

### Requirement: Documentation screenshots are captured from a running product

A screenshot used in this repository's documentation SHALL be captured
from the running standalone UI by an end-to-end test, not taken by hand.

A hand-taken screenshot goes stale silently: the screen changes, the
picture does not, and nothing fails. One captured by a test fails when the
element it waits for is gone, so a screen that changed is reported rather
than quietly misrepresented.

A picture that a capture takes is not fresh by being captured: it is
fresh by being committed after the screen last changed. A change that
redraws a screen SHALL commit the picture its capture then produces,
rather than restoring the picture that was there. A capture suite
rewrites every picture it takes, and discarding that output leaves the
committed picture exactly as stale as a hand-taken one, with nothing to
say so.

This applies to the extension's documentation as well as the standalone
application's. A screen that is the shared web UI rendered inside a
webview is not an editor surface: it is reachable from the browser and
SHALL be captured there, whichever host a reader sees it in.

Where a surface cannot be driven this way — the editor's own tree views,
menus and quick-picks are not reachable from a browser — documentation
SHALL be written to stand without a picture of it, or SHALL carry one
that is explicitly listed as hand-taken, with the reason and the date it
was taken. An unlisted hand-taken picture SHALL NOT be used: the defect
is not that a picture was taken by hand, it is that nobody can tell
which pictures those are.

#### Scenario: A screen changes under a captured screenshot

- **WHEN** a screen a documentation screenshot depends on changes
- **THEN** the capture fails on the element it can no longer find, rather
  than producing a picture of the wrong screen

#### Scenario: A change that redraws a screen

- **WHEN** a change alters what a captured screen draws
- **THEN** that change commits the picture its capture produces, rather
  than restoring the one that was there

#### Scenario: A webview screen documented for the extension

- **WHEN** documentation for the VS Code extension shows a screen that
  the shared web UI renders
- **THEN** the picture is captured from the standalone shell by an
  end-to-end test

#### Scenario: An editor-native surface

- **WHEN** a documented surface is drawn by the editor itself
- **THEN** either the documentation stands without a picture, or the
  picture is listed as hand-taken with its reason and the date it was
  taken

### Requirement: A change is dated by evidence, and each date says where it came from

A change SHALL carry the dates it can be dated by — when it was
proposed, when it was first worked on, when it was last worked on, and
when it was archived — and each SHALL carry the source it was read from.

A date read from a commit and a date read from a directory name are
different claims. Presented alike they plot alike, and the one that
survives someone renaming a directory is not the one that looks the
same.

The day a date falls on SHALL be the day where the action happened, as
its record states it, whichever source it was read from. A commit made
at half past two in the morning in one timezone is that day to the
person who made it and to the directory the archive named; a reading
that moves it to the previous day for one source and not the other
makes the two sources disagree about one action.

Evidence that work happened SHALL be a task that was finished or a run
that was recorded, never a line that was merely written. A change's task
list is created by the same commit that proposes it, so dating work by
when its lines were written reports the proposal date under another
name — measured across 185 changes, that field was exactly zero days
after the proposal for every one of them. A run that was recorded SHALL
be evidence in every host, not only where a test can supply it.

A date that cannot be determined SHALL be reported as absent, with its
source saying so. A missing date filled in with today's is the kind of
figure that is believed because it looks computed. A date that cannot be
read SHALL be absent too, with its source saying it was unreadable, and
SHALL NOT fail the reading of any other change.

Dates SHALL be read from the repository's own record — the commits that
added the files, the times its task lines were checked, the runs
recorded against it — before any convention about how a file or
directory is named. A convention is not followed by someone who has not
read it, and a change created by such a person is the case this exists
for.

A date SHALL NOT be read from a field a person writes by hand. Nothing
checks it against what the repository records, so it is the one that
goes wrong.

#### Scenario: A change archived by the archive command

- **WHEN** a change's dates are read after `openspec archive` moved it
- **THEN** the archived date comes from the commit that moved it, and
  says so

#### Scenario: A change archived early in the morning

- **WHEN** the commit that archived a change was made after midnight in
  the committer's timezone
- **THEN** its archived day is that day, the same day its directory
  names

#### Scenario: A change archived by moving the directory

- **WHEN** the directory carries no dated prefix and no commit moved it
- **THEN** the archived date is reported as absent rather than guessed

#### Scenario: A directory name that is not a date

- **WHEN** an archived directory carries a prefix shaped like a date
  that is not one, and no commit dates it
- **THEN** its archived date is absent and says it was unreadable, and
  every other change is still dated

#### Scenario: When the work happened

- **WHEN** a change's tasks were checked over several days
- **THEN** the first and last of those are carried, distinct from when
  the change was proposed and when it was archived

#### Scenario: A task list written but never worked

- **WHEN** a change's task list exists and nothing in it is checked, and
  no run is recorded against it
- **THEN** no work dates are carried, rather than the date the file was
  written

#### Scenario: A run before the first checked task

- **WHEN** a run is recorded against a change before any of its tasks is
  checked, and the timeline is read through a host
- **THEN** the work started when the run did, and says it came from the
  audit log

#### Scenario: A change nobody has committed

- **WHEN** a change exists only in the working tree
- **THEN** its proposed date is absent, and its source says there is
  nothing to read it from

### Requirement: What a project finished is readable as a chart

What a project finished and how long its changes took SHALL be readable
as a chart, in every host that shows the timeline.

Reading the shape of a project's work by opening its change directories
does not scale past the first few dozen; this repository carries 185.

Every chart SHALL state what it rests on: how many changes it drew, how
many were left out for having no date, and how many of its dates came
from a commit rather than from a naming convention. A chart that drops
the source plots an inference and a measurement identically, which is
the confusion the dates were built to remove.

A chart SHALL NOT be shown for a figure measured to be flat. A chart of
a quantity that is nearly always zero reads as a finding rather than as
an absence, and the absence is the finding. The sentence saying so SHALL
be computed from the changes shown, not stated as a fact about one
repository to every user.

Every chart's values SHALL also be readable as text, so what it shows
can be read by a screen reader and copied.

What a chart computes SHALL live in core, so a host that shows the same
figure in another form — a report, a tree — draws it from the same
function. A bucket SHALL be named by its boundaries.

#### Scenario: Reading what was finished

- **WHEN** the timeline is shown for a set of changes
- **THEN** a chart shows how many were archived per day, with how many
  changes it rests on and where their dates came from

#### Scenario: A change with no date

- **WHEN** a change carries no archived date
- **THEN** it is excluded from the chart and counted as excluded, rather
  than plotted at a guessed date

#### Scenario: Reading a chart as text

- **WHEN** a chart is shown
- **THEN** the same values are present as text

#### Scenario: The chart that is not drawn

- **WHEN** the timeline is shown for a workspace
- **THEN** the sentence explaining the absent work-duration chart gives
  that workspace's own count of changes and how many were flat

### Requirement: What is waiting on a person is readable in every host

Unticked items that no implementing agent will close SHALL be readable
in every host, naming the change each belongs to and who each waits on.

A judgement **deferred** from a change SHALL be collected too, from a
single list the workspace keeps, and SHALL name the change that raised
it. A judgement about a shipped thing outlives the change that shipped
it, and holding a change open until somebody makes that judgement is
what left six changes active for a day.

The archive SHALL NOT be read for this. Measured on 2026-09-20, this
repository's 285 archived changes hold 1.76 MB of task lists: 309 ms to
read and 74 ms merely to `stat`, on every collection, to find one
deferred judgement.

A change waiting on a live check and a change nobody has started are the
same row in a list of changes: both are in progress with a task open.
Telling them apart by opening each change's task file does not scale, and
this repository has already been asked to.

An item SHALL say whether it waits on a person or on a named agent. "No
agent can make this check" and "the agent running this change cannot
make it" are different facts, and only the first is a question for a
person. An item naming an agent SHALL name it by its registry id, and an
id that is not registered SHALL be reported as unknown rather than
counted as delegated - an item delegated to nobody looks assigned and is
not.

An item that names an agent SHALL also state the evidence that agent
must record, and SHALL be ticked only with that evidence recorded beside
it. An agent asked to confirm that something works will confirm that it
works; an agent asked to quote a line either has it or does not.

The collecting SHALL be done in one place both hosts read. Two walks over
the same files drift into two answers about the same workspace.

#### Scenario: A change waiting on a live check

- **WHEN** an active change has an unticked item that no implementing
  agent will close
- **THEN** it is listed as waiting, naming the change, the item, and who
  it waits on

#### Scenario: An item delegated to an agent

- **WHEN** an active change has an unticked item naming a registered
  agent
- **THEN** it is listed as waiting on that agent, distinctly from the
  items waiting on a person

#### Scenario: An item naming an agent that is not registered

- **WHEN** an unticked item names an agent id the registry does not
  carry
- **THEN** it is reported as waiting on an unknown agent, not counted as
  delegated

#### Scenario: Nothing waiting

- **WHEN** no active change has such an unticked item
- **THEN** the surface says nothing is waiting, and how many changes it
  read

#### Scenario: The collecting fails

- **WHEN** the task files of a workspace cannot be read
- **THEN** the surface says the inbox could not be read, and why, rather
  than showing no block

#### Scenario: A deferred judgement outlives its change

- **WHEN** a change with a deferred item is archived
- **THEN** the judgement is still collected, from the workspace's
  deferred list, naming the change that raised it

### Requirement: An unaccounted-for documentation picture fails a check

Every image file under the repository's documentation images directory
SHALL be either produced by a named end-to-end capture or listed, with a
reason from a closed set and the date it was taken, as one no capture
can produce. A file that is neither SHALL fail a repository check that
names it.

The requirement above states what must be true; without a check, what is
true is that twenty pictures drifted for six weeks and nothing said so.

A listing that names a file which no longer exists SHALL fail the same
check: a list that outlives what it describes stops being a description
of the repository.

#### Scenario: A picture is added by hand

- **WHEN** an image is added to the documentation images directory with
  neither a capture that writes it nor an entry explaining why none can
- **THEN** the check fails and names that file

#### Scenario: A listed picture is deleted

- **WHEN** a listed hand-taken picture is removed from the repository
  and its entry is left behind
- **THEN** the check fails and names the entry

### Requirement: An article's pictures of the product are the documentation's captured pictures

An article in `docs/articles/` SHALL show the product only through
pictures under the documentation images directory. Those pictures are
produced by a named end-to-end capture, so the article's pictures are held
to the same check as the documentation's.

A picture in an article that is not of the product, such as a cover
illustration, MAY live beside the article. It SHALL NOT show a screen of
the product.

#### Scenario: An article shows a feature

- **WHEN** an article in `docs/articles/` includes a picture of a screen of
  the product
- **THEN** the picture's path is under `docs/images/`, and a capture writes
  that file

#### Scenario: An article's cover

- **WHEN** an article carries a cover illustration
- **THEN** the cover sits beside the article, and shows no screen of the
  product

### Requirement: When every change was proposed and archived is readable in one pass

When each change of a workspace was proposed and archived, and how many of
its tasks are done, SHALL be readable in one pass over the workspace, at a
cost that does not grow by a git call per change.

A screen that compares a workspace's changes needs every change's dates
before it can draw anything. Read one change at a time, this repository's
264 changes cost 62 seconds, measured on 2026-09-17 — a screen nobody
waits for, and the same measurement that made the archive's dates a single
call one level down.

Every date the pass returns SHALL carry the source it was read from, and
SHALL be assembled by the same rule as a date read for one change: a
commit before a naming convention, an absent date reported as absent, and
the day as its own record states it.

Where the pass reads a date differently from the per-change read, it SHALL
be a difference of how the evidence was gathered and not of what the date
means. Reading when a change's `proposal.md` first appeared at that
change's own path, rather than following the file through renames, reports
a later instant for a change renamed after it was proposed; both are
commits, both name that as their source, and the day is the same.

A change that cannot be dated SHALL still be returned, with its dates
absent, rather than dropped from a reading that claims to cover the
workspace.

#### Scenario: Reading a whole workspace's dates

- **WHEN** the dates of a workspace's changes are read in one pass
- **THEN** every active and archived change is returned with its proposed
  date, its archived date, the source of each, and its done and total task
  counts

#### Scenario: An archived change

- **WHEN** a change was moved under `archive/` by a commit
- **THEN** its archived date comes from that commit and says so, and its
  proposed date comes from the commit that added its proposal

#### Scenario: A change nobody has committed

- **WHEN** a change exists only in the working tree
- **THEN** it is returned with its proposed date absent and its source
  saying there is nothing to read it from

#### Scenario: A workspace with no history

- **WHEN** the workspace is not a git repository
- **THEN** every change is returned with its dates absent, rather than the
  read failing

### Requirement: A directory with no documents is not a change

A directory under `openspec/changes/` that carries none of a change's
documents — no proposal, no design, no task list and no spec deltas — SHALL
NOT be listed as a change.

Listing one is how two archived changes came back as "No tasks" beside real
work on 2026-09-18: `openspec archive` moved their documents and left the
`harness.json` the settings panel had written, and every directory under
`openspec/changes/` was a change.

It SHALL be readable as what it is instead: a leftover, carrying the names
of the files it holds, whether every one of them is a file the product
writes, and whether a change of the same name is already archived.

Where a caller asks for drafts, as the Pipeline's reading of what can be
started does, a directory with no documents whose name was never archived
SHALL be read as a change: somebody's start, Drafted until its proposal is
written (ADR 0037, amended 2026-09-25). One whose name was archived SHALL
stay a leftover. The Pipeline drew no card for a change made before its
proposal, so propose, the one thing it wants, could not be started from
it (reported by a user on 2026-09-24).

#### Scenario: A directory holding only what the product wrote

- **WHEN** a change has been archived and its directory still holds a file
  the product wrote
- **THEN** the workspace's changes do not include it, and it is reported as
  a leftover naming that file

#### Scenario: A change being started by hand

- **WHEN** a directory holds a change's schema declaration and nothing else
- **THEN** it is reported as a leftover carrying a file the product does not
  write, and nothing about it says it can be cleared

#### Scenario: A change with documents

- **WHEN** a directory holds any of the change's documents
- **THEN** it is a change, whatever else it holds

#### Scenario: A change being started, read for the Pipeline

- **WHEN** a directory holds a change's schema declaration and nothing else,
  nothing of its name is archived, and drafts are asked for
- **THEN** it is read as a change

#### Scenario: A leftover, read for the Pipeline

- **WHEN** a directory holds only a file the product wrote, a change of its
  name is archived, and drafts are asked for
- **THEN** it is not read as a change

### Requirement: What the product left behind is cleared, and what might be someone's work is not

A leftover SHALL be removed by the product only where a change of its name
is already in the archive and every file it holds is one the product itself
writes. Every other leftover SHALL be reported and left alone.

An automatic removal cannot tell an archived change's leavings from a
change somebody is about to write, and only one of those two mistakes is
recoverable.

The removal SHALL run where a workspace is read and again on a settled
interval, in every host, and SHALL be safe to run twice: a directory
already gone is not a failure. A sweep that fails SHALL be reported beside
what it found rather than raised as an error the reader must answer.

#### Scenario: Clearing an archived change's leavings

- **WHEN** the sweep finds a directory whose change is archived and which
  holds only files the product writes
- **THEN** the directory is removed, and what was removed is named

#### Scenario: Leaving a possible beginning alone

- **WHEN** the sweep finds a directory with no documents and no archived
  change of that name
- **THEN** nothing is removed, and the directory is reported with what it
  holds

#### Scenario: A sweep that cannot remove

- **WHEN** removing a leftover fails
- **THEN** the failure is reported with the rest of the reading, and the
  other leftovers are still reported

### Requirement: A working directory that is finished with is reported

Every working directory the workspace surveys SHALL say whether it is
finished with: its branch merged into the default branch or gone from the
remote, its tree clean, and no run recorded against it.

Three working directories stood beside this repository on 2026-09-18 and
two were on branches whose pull requests had merged days before. Nothing
said so, so they stayed.

A working directory SHALL NOT be removed except by a person's own action.
It can hold uncommitted work, and its installed packages may be links into
the primary directory, where a recursive delete takes the primary
directory's packages with it; that action SHALL remove such links as links
before removing the directory.

#### Scenario: A directory whose work has landed

- **WHEN** a surveyed directory's branch is merged, its tree is clean and no
  run is recorded against it
- **THEN** it is reported as finished with, naming its branch and what made
  it so

#### Scenario: A directory that still holds work

- **WHEN** a surveyed directory has uncommitted changes
- **THEN** it is not reported as finished with, whatever its branch says

#### Scenario: Removing one

- **WHEN** a person removes a working directory that was reported as
  finished with
- **THEN** its links are removed as links first, and the primary
  directory's packages are untouched

### Requirement: Work that is finished and did not land is said so

Where every item of a change is closed, a host SHALL say so plainly
when the work did not land:

- the change has no pull request at all, which means the work exists
  only in a working directory and has left no other trace;
- the change's pull request was closed without merging, which means the
  work was declared done and then rejected.

Neither SHALL be said where pull requests could not be read: a source
that did not answer is not evidence of absence.

#### Scenario: Finished, and never pushed anywhere

- **WHEN** a change's items are all closed and no pull request exists
  for it
- **THEN** the host says the work never left this machine

#### Scenario: Finished, and rejected

- **WHEN** a change's items are all closed and its pull request was
  closed without merging
- **THEN** the host says so

#### Scenario: Pull requests could not be read

- **WHEN** the pull request source did not answer
- **THEN** neither is said

### Requirement: A settled judgement says what settled it

A deferred judgement that is ticked in the workspace's list SHALL say, on
its own line, what settled it: what was seen or done, and when or where.
A tick alone SHALL NOT stand: a judgement is about a shipped thing, and a
month later the line is all there is of it.

#### Scenario: A judgement the product answered

- **WHEN** a judgement asking whether the sweep rebases a behind branch
  is ticked
- **THEN** its line names what the sweep did, on what, and when it was
  seen

### Requirement: A working directory on no branch is finished with where the default branch contains its commit

A surveyed working directory on no branch SHALL be reported as finished
with where the default branch already contains the commit it is at, its
tree is clean and no run is recorded against it. It SHALL be reported as
`merged` and SHALL name no branch.

It SHALL be offered for removal beside a press and SHALL NOT be removed by
a sweep: a directory on no branch cannot be told from one made a moment ago
for work still to come, and removing it unasked can take it from under
somebody.

#### Scenario: A detached directory at a commit main contains

- **WHEN** a directory is on no branch, at a commit the default branch
  contains, its tree is clean and no run is recorded against it
- **THEN** it is reported as finished with, naming no branch, and is
  offered for removal

#### Scenario: A detached directory ahead of main

- **WHEN** a directory is on no branch and its commit is not contained in
  the default branch
- **THEN** it is not reported as finished with

#### Scenario: A detached directory that holds work or a run

- **WHEN** such a directory's tree is not clean, or a run is recorded
  against it
- **THEN** it is not reported as finished with

#### Scenario: The sweep meets a detached directory

- **WHEN** the workspace sweep reads a directory on no branch
- **THEN** it keeps it, as it did, and removes nothing

### Requirement: An operator can preview specification updates before archive

Both hosts SHALL offer Show Archive Preview for an active change. The preview SHALL identify the committed delta and the locally known default branch or explain when those commits cannot be resolved. It SHALL show the specification patch or the exact archive refusal. It SHALL report requirements changed since the common ancestor and requirements also named by another local active change branch. Opening the preview SHALL leave the user's index, files and refs unchanged.

#### Scenario: The archive would update a specification

- **WHEN** a committed delta applies cleanly to the locally known default branch
- **THEN** the preview displays the resulting specification patch.

#### Scenario: Another change modifies the same requirement

- **WHEN** another local active change branch includes the same capability and requirement
- **THEN** the preview names both the requirement and the other change.

#### Scenario: The archive CLI refuses a delta

- **WHEN** the isolated archive refuses the delta
- **THEN** the preview displays the refusal and does not write to the user's repository.

### Requirement: Pipeline cards show specification overlaps before Apply

Both hosts SHALL offer Show Spec Overlaps on an active Pipeline card before Apply. The report SHALL use the same committed requirement analysis as Archive Preview. It SHALL show matching requirements changed since the common ancestor and the other locally known change branches that name those requirements. The report SHALL explain the commits and any unavailable or limited inputs. Opening the report SHALL leave the repository and running processes unchanged.

#### Scenario: Two parallel changes name the same requirement

- **WHEN** the operator selects Show Spec Overlaps before Apply for a committed change with a requirement also named in another local change
- **THEN** the report identifies the capability, requirement and other change
- **AND** it shows the committed versions available for comparing the requirement at the common ancestor, default branch and proposed delta

#### Scenario: No local history can establish a clean comparison

- **WHEN** committed deltas, default-branch history or part of the local branch list cannot be inspected
- **THEN** the report explains the unavailable information or inspection limit.

### Requirement: Workbench displays OpenSpec stores and saved worksets

Both hosts SHALL offer a read-only Workspace view that lists locally registered OpenSpec stores and saved worksets with their member paths. A selected registered store SHALL expose its available specification identifiers and counts. The view SHALL explain when the installed upstream CLI cannot provide a listing.

#### Scenario: A workspace uses a registered planning store

- **WHEN** the operator opens the Stores and Worksets view and selects a registered store
- **THEN** the view lists that store's specifications and shows the paths and members of saved worksets.

### Requirement: Specs can show exact requirement history

Workbench SHALL let users select a canonical requirement and see matching active and archived deltas, scenario references and available Git history evidence.

#### Scenario: An active change modifies the selected requirement

- **WHEN** the user opens a requirement from its canonical capability
- **THEN** the history identifies the matching change and source file
- **AND** requirements with the same title in other capabilities are excluded

#### Scenario: The available history is limited

- **WHEN** Workbench cannot inspect all matching sources
- **THEN** it discloses the limit rather than presenting the matches as exhaustive

### Requirement: Current OpenSpec planning checkout

Workbench SHALL display the OpenSpec CLI's resolved planning root in the OpenSpec Locations view in both hosts. Workbench SHALL distinguish dedicated and shared Store checkouts. It SHALL preserve the Store and Workset catalog actions when the planning root cannot be resolved.

#### Scenario: A code worktree has a dedicated Store checkout

- **WHEN** the current workspace has a dedicated binding separate from the registered Store checkout
- **THEN** the current planning location identifies the Store and displays the actual dedicated checkout path
- **AND** the registered Store path remains identifiable in its own list

#### Scenario: A code worktree requires an unavailable binding

- **WHEN** OpenSpec cannot resolve the current planning root
- **THEN** the view shows an unavailable planning location and the available diagnosis
- **AND** it does not treat the registered checkout as the current planning location

#### Scenario: The workspace uses the repository or a shared Store

- **WHEN** OpenSpec resolves the workspace to its own planning root or a shared Store checkout
- **THEN** the view displays the resolved path with the appropriate location type

### Requirement: Offline change brief

Workbench SHALL export the current planning documents as a self-contained HTML page.

#### Scenario: Share a draft

- **WHEN** an operator saves a brief
- **THEN** the page SHALL show the working proposal, optional design, delta specs and unanswered operator questions, identifying missing sections

#### Scenario: Open offline

- **WHEN** the recipient opens the page offline
- **THEN** the page SHALL render as a standalone document and treat repository content as text without network requests or executable markup

#### Scenario: Unsafe input

- **WHEN** a required input is unreadable, outside the change or exceeds the size limit
- **THEN** the action SHALL report the problem without saving partial content

### Requirement: Review possible specification drift

Workbench SHALL present the evidence for candidate requirements without modifying specifications.

#### Scenario: Review manual edits

- **WHEN** a reviewer selects the local diff or a commit
- **THEN** the report SHALL show candidate requirements with the changed file, line and matching declared scope

#### Scenario: Missing evidence

- **WHEN** no declaration matches the selected changes or the diff is incomplete
- **THEN** the report SHALL disclose the limitation and avoid asserting the specification is current

#### Scenario: Read-only review

- **WHEN** a report is generated
- **THEN** the system SHALL leave the working tree and Git history untouched
