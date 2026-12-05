## 1. First review

- [x] 1.1 Make the existing example easy to find and state the one sample review task in both hosts.
- [x] 1.2 Offer the same optional feedback draft after a successful sample summary copy.
- [x] 1.3 Document the short exercise and the applicable release notes.

## 2. Verification

- [x] 2.1 Check the example and feedback in Core, standalone and VS Code, including a failed clipboard write and the draft destination.
- [x] 2.2 Verify the browser exercise and native host behavior, typecheck affected packages, lint touched files, and validate the proposal and changeset.

## Local evidence

- Core message and action vocabulary passed 12 tests. Native commands,
  vocabulary and entry-point tests passed 15 checks. Web control vocabulary
  passed three checks.
- The standalone Chromium fixture opened Try PR Review, linked the sample
  testcase, copied the summary and found the optional fixed GitHub draft.
- Core, Shared UI, Server and VS Code typechecked. Scoped ESLint, strict
  OpenSpec validation and the release notes check passed.

Full verification passed in Gitea Quality run 11095 on implementation head 5853fba851c01e2ac586507348649796aa05c339.
