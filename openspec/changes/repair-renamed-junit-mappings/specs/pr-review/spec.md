## ADDED Requirements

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
