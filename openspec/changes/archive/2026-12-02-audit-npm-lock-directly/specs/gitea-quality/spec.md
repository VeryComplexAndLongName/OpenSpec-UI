## ADDED Requirements

### Requirement: Production audit uses the committed package lock
The standalone dependency audit job SHALL submit production dependency versions from the committed npm package lock. The job SHALL retain the existing advisory timeout, report handling and quality gate.

#### Scenario: An audit runs in a clean checkout
- **WHEN** the dependency audit runs without node_modules
- **THEN** it reads the package lock and evaluates production advisories
