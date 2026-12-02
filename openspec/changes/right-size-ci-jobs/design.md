## Context
Measured container peaks were approximately 1.1 GiB for audit, 1.6 GiB for change validation, 2.5 GiB for the build, 2.2 GiB for browser checks and 3.8 GiB for the extension suite.

## Decision
Use 2, 3, 4, 4 and 5 GiB respectively and allow one CPU for audit and validation. Keep two CPUs for compilation and browser work. Preserve host IPC for Playwright. Host admission uses the actual Docker bounds plus overhead. Keep the unmeasured release-package path on the existing profile.

## Validation
Verify the workflow contract and all checks in Gitea at the new limits. Inspect running job containers to confirm Docker applied the bounds.
