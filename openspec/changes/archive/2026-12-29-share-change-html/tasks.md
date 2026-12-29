## 1. Implementation and verification

- [x] 1.1 Implement the brief reader and renderer in Core. Check change-brief.test.ts and decisions-file.test.ts for missing, unsafe and answered inputs.
- [x] 1.2 Implement spec-drift.ts using change-scope.ts. Test spec-drift.test.ts with committed and working changes, invalid revisions and missing declarations.
- [x] 1.3 Wire both actions in REST, shared UI and VS Code. Run targeted action and host tests, codicons.test.ts and one-way-in.test.ts and exercise the exported page and drift report in an isolated browser.
- [x] 1.4 Document both actions in docs/how-to/review-change-scope.md. Run targeted ESLint and TypeScript in core, webui, server and extension.
- [x] 1.5 Check the proposal Changelog against the Changesets entry for openspec-ui-vscode, @openspec-ui/server. Verify release note parsing with the targeted manifest tests.
- [x] 1.6 Validate this change with OpenSpec strict mode.

Gitea Quality [run 19058](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19058) passed on implementation head `9d02a99247821642abee5e7c9f806e6889a6f7b2`.
