## ADDED Requirements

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
