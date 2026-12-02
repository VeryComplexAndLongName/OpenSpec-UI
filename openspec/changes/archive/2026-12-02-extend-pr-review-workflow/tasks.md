## 1. Review decision

- [x] 1.1 Add revision-qualified merge readiness and expose it in the existing review.
- [x] 1.2 Add bounded, separate baseline JUnit import and comparison in both hosts.

## 2. First review and specification history

- [x] 2.1 Add an isolated guided PR Review example for linking a test and copying the summary.
- [x] 2.2 Show exact requirement matches from the Specs view in both hosts.

## 3. Verification

- [x] 3.1 Run focused tests for merge readiness, baseline JUnit comparison, the exercise, and requirement history. Verify affected host contracts and TypeScript projects.
- [x] 3.2 Validate this change strictly and check the authored release notes.

## Local evidence

- Core PR Review, JUnit and HTTP forge suites passed 61 checks. Five focused
  merge-decision, comparison and requirement-history cases passed after the
  Gitea approval evidence was added.
- The standalone review and history components and control vocabulary passed
  21 tests. The authenticated REST contracts and worktree guards passed 12.
- Native review actions passed 10 focused checks. The command manifest and
  interaction vocabulary passed 13 checks after adding the history action.
- A real Chromium fixture opened the example, associated the empty postal
  code testcase and copied the updated summary.
- TypeScript checked Core, Shared UI, Server and VS Code. Scoped ESLint, strict
  OpenSpec validation and the authored changeset check passed.

Full verification passed in Gitea Quality run 10242 on implementation head 0ad36647bafde9a9662003d93c755c37729c4e94.
