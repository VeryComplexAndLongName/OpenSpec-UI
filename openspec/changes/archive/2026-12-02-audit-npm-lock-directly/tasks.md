## 1. Audit directly from the lock file

- [x] 1.1 Remove the redundant project dependency installation from the audit job.
- [x] 1.2 Verify the lock-only audit with npm 10.9.0. The advisory request contained 159 production packages, omitted Playwright, and left no `node_modules` directory.

The Gitea quality gate verifies the pull request before merge.
