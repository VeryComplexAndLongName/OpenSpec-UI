# release-requirement-comparison Specification

## Purpose
Show what changed in a repository's canonical OpenSpec requirements between
two release tags and make the recorded verification context easy to find.

## Requirements

### Requirement: A reviewer can compare requirements between two local release tags

Both hosts SHALL resolve two selected local tags to immutable commits
and compare canonical requirements by capability and exact heading.
The report SHALL identify additions, modifications, and removals and
SHALL be copyable for release notes.

#### Scenario: A reviewer selects two existing tags

- **WHEN** the person chooses a base tag and a target tag
- **THEN** Workbench shows the resolved commits and requirement changes without changing the checkout

### Requirement: The comparison points to archived evidence

The report SHALL show matching archive entries from the compared release
interval. It SHALL show available scenario test associations and links to
committed verification notes as historical evidence.

#### Scenario: An archived delta matches a changed requirement

- **WHEN** a changed requirement has a matching archived delta
- **THEN** the report shows the archive and any recorded test evidence without claiming it was rerun on the release commit
