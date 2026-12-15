## 1. Implementation

- [x] 1.1 Resolve the CLI planning target and preserve catalog results independently of context errors.
- [x] 1.2 Display the resolved target in both locations views and explain how to inspect a dedicated checkout before an upstream operation.
- [x] 1.3 Add changeset notes for the VS Code extension and standalone app.

## 2. Verification

- [x] 2.1 Run the named Core, standalone, server, and VS Code Locations tests for the CLI decoder, authenticated response and displayed paths. All 38 selected tests passed.
- [x] 2.2 Smoke-test the parser with real OpenSpec 2.4.1 shared, unbound, bound and moved Store checkouts in an isolated CLI registry. Strict change validation, affected project typechecks and changed-file ESLint passed. The optional lifecycle example resolved to the suggest action at the archive-completed hook.

Complete verification runs in Gitea Quality on the pull request.

Gitea Quality [run 14560](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/14560) passed on implementation head `f15b6fd6c9956994290ec1ce3022f4ac8fd61906`.
