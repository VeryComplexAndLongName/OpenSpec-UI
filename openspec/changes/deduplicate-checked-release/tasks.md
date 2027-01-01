## 1. Reconcile checked releases

- [x] 1.1 Change the schedule and gate in `.gitea/workflows/release.yml` and document the retry policy in `docs/migration/gitea.md`.
- [x] 1.2 Check exact main history in `scripts/mirror-tested-release.mjs` and cover the decisions in `scripts/mirror-tested-release.test.mjs`.
- [x] 1.3 Enforce the triggers and job guard in `scripts/check-publish-workflow.mjs` and `scripts/check-publish-workflow.test.mjs`.
- [x] 1.4 Run `node scripts/check-publish-workflow.mjs`, `node --test scripts/check-publish-workflow.test.mjs scripts/mirror-tested-release.test.mjs` and `openspec validate deduplicate-checked-release --strict`. All passed, including 26 tests with Git Bash and ESLint on the four edited scripts. A read-only replay of current main history skipped the previous attempt and allowed recovery when the event was omitted.

- [x] 1.5 Verify the runner policy in `scripts/gitea-ci.test.mjs` with `node --test scripts/gitea-ci.test.mjs`. All nine tests passed. Only the read-only reconciliation job uses `ci-short` within the release workflow.

## Post-merge verification

The full PR gate runs in CI. Before archiving, record the PR and main Quality results, the event-driven producer and the first scheduled check for the same commit in `.gitea/workflows/release.yml`. Confirm that the timer skipped preparation and retained the two-hour interval.
