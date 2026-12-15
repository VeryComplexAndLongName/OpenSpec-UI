## Context

Change validation uses the installed CLI through the Workbench adapter. The browser and VS Code suites also discover the installed CLI on PATH. The Workbench adapter has passed a Windows smoke test with real OpenSpec 2.4.1 outputs, including strict validation and archiving.

## Decision

Set one exact OpenSpec version in the quality workflow environment. Use the existing installation steps in all three consumers and verify the whole workflow on the pull request. OpenSpec 2.4.1 supports the Node version already pinned by the workflow.

## Rollback

Revert the workflow pin if the new version causes a regression. The change does not edit project configuration, install skills, migrate data, or depend on the 2.4-only store and preset settings.

## Verification

Gitea Quality run 14548 passed on the reviewed implementation head. The targeted checks and test coverage are recorded in tasks.md.
