# codex-review-policy Specification

## Purpose
Document the delegated review policy and preserve independent checks.

## Requirements

### Requirement: Delegated Codex review

Repository instructions SHALL identify Codex as the delegated reviewer and require a recorded review decision.

#### Scenario: An ordinary review

- **WHEN** an agent prepares a change for merge
- **THEN** it follows the Codex review policy without requesting routine owner confirmation

#### Scenario: Independent checks

- **WHEN** a branch or a separate approval requirement needs human action
- **THEN** the agent reports the specific blocker and keeps the required checks in force
