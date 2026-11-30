## 1. Share findings in PR Review

- [x] 1.1 Add forge adapters that pin the repository, identify the authenticated author, and find or write that author's marked comment. Exercise pagination, another author's comment and supported request paths with fixtures.
- [x] 1.2 Add a commit-qualified preview and explicit publish in the shared Core. Verify stale review, changed findings, changed destination or account, and repeat publish handling.
- [x] 1.3 Expose the preview and publish action in standalone and native VS Code. Keep the HTTP worktree write guard. Exercise the endpoint and both confirmation flows without posting to an actual PR.
- [x] 1.4 Document the action, add the changeset, and run the targeted tests, changed-path lint, affected types, and strict OpenSpec validation.

## Local verification

- Node 24.21.0 and npm 10.9.0 ran the focused Core comments and PR Review tests (7), standalone preview test (1), native confirmation tests (3), and authenticated HTTP fixtures (7). All 18 selected tests passed.
- The simulated forge verified confirmation and the exact submitted body without posting to an actual request. The HTTP suite exercises the worktree write guard before a publish.
- ESLint passed on the changed TypeScript paths. Typechecks for Core, standalone app, server and VS Code, changeset lint, strict OpenSpec validation and whitespace checks passed.
- Gitea Quality 9526 found a button outside the action vocabulary and an inline notification outside the message register. The named action, registered message and regenerated message reference passed the 7 message-register tests, 3 vocabulary tests, the standalone confirmation test and 3 native adapter cases on repeat.

Full Gitea Quality run 9539 passed on implementation head e0b58934c93d8109695a9e33631649b23d9c5e0b.
