## 1. Repair mappings in PR Review

- [x] 1.1 Resolve existing JUnit associations independently and display unresolved rows with valid evidence still present. Cover historical evidence, malformed data and duplicate entries in `junit-evidence.test.ts`.
- [x] 1.2 Preview and save a move from an unresolved row to a selected current scenario. Use the existing guarded mapping transaction and test deduplication, stale previews and explicit target selection.
- [x] 1.3 Expose the repair in standalone PR Review and native VS Code. Exercise the web component and the server and native host contracts for preview and save.
- [x] 1.4 Document the workflow, add the changeset, and record focused tests, changed-path lint, affected-project typechecks and strict OpenSpec validation.

## Local verification

- Node 24.21.0 and npm 10.9.0 ran the focused JUnit cases. Core passed 21 tests, the web review passed 5, the native VS Code adapter passed 6, and the authenticated server contract passed 3 on an isolated repeat.
- Core exercised the real Git mapping transaction. The server exercised preview and save over HTTP and preserved the original association and an unrelated draft edit. The web and native adapter cases exercised the confirmation flow.
- ESLint passed on the nine changed TypeScript paths. The four affected TypeScript workspace checks, changeset lint, strict OpenSpec validation and git diff whitespace checks passed.

Full Gitea Quality run 9485 passed on implementation head 22a65118782e5364b6677df9a145734f91b4dc5e.
