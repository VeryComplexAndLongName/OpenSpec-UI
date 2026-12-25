## 1. Production extraction

- [x] 1.1 Use the existing Domino dependency in packages/core/package.json.
- [x] 1.2 Match that dependency in packages/cli/package.json.
- [x] 1.3 Externalize the DOM package in packages/cli/scripts/build.mjs.
- [x] 1.8 Declare the scoped Domino entry point in packages/core/src/mixmark-domino.d.ts.
- [x] 1.4 Update toMarkdown in packages/core/src/web-research.ts with fixed selectors and safe text nodes.
- [x] 1.5 Verify nested tables and hidden elements in packages/core/src/web-research.test.ts.
- [x] 1.6 Regenerate package-lock.json and verify zero production findings with npm audit --omit=dev --package-lock-only.
- [x] 1.7 Record the three delivery patches in .changeset/web-research-parser.md.

## 2. Scoped verification

- [x] 2.1 Run vitest run --config packages/core/vitest.config.ts packages/core/src/web-research.test.ts and record results.
- [x] 2.2 Check the Core TypeScript project with tsc --noEmit -p packages/core/tsconfig.json.
- [x] 2.3 Lint packages/core/src/web-research.ts and packages/core/src/web-research.test.ts and the scoped declaration with ESLint.
- [x] 2.4 Check the CLI distribution with npm run smoke:package --workspace @openspec-ui/cli.
- [x] 2.5 Verify the delta against openspec/specs/web-research/spec.md before the PR.


## Evidence

Node 24.21.0 and npm 10.9.0. Production audit returned zero findings. All 19 web research tests passed, including nested table and hidden content coverage. Core type checking, scoped ESLint and changeset validation passed. The CLI production tarball opened the local Workbench and passed the HTTP and WebSocket authentication checks. Gitea runs the full suites.

The local dependency review used scripts/review-dependency-diff.mjs with the main lockfile, the updated lockfile and the full npm audit report. It returned unknown=false and no findings. The first Gitea run failed before this check started while fetching setup-node.
