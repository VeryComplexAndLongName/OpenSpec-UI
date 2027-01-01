## 1. Reconcile checked releases

- [x] 1.1 Change the schedule and gate in `.gitea/workflows/release.yml` and document the retry policy in `docs/migration/gitea.md`.
- [x] 1.2 Check exact main history in `scripts/mirror-tested-release.mjs` and cover the decisions in `scripts/mirror-tested-release.test.mjs`.
- [x] 1.3 Enforce the triggers and job guard in `scripts/check-publish-workflow.mjs` and `scripts/check-publish-workflow.test.mjs`.
- [x] 1.4 Run `node scripts/check-publish-workflow.mjs`, `node --test scripts/check-publish-workflow.test.mjs scripts/mirror-tested-release.test.mjs` and `openspec validate deduplicate-checked-release --strict`. All passed, including 26 tests with Git Bash and ESLint on the four edited scripts. A read-only replay of current main history skipped the previous attempt and allowed recovery when the event was omitted.

- [x] 1.5 Verify the runner policy in `scripts/gitea-ci.test.mjs` with `node --test scripts/gitea-ci.test.mjs`. All nine tests passed. Only the read-only reconciliation job uses `ci-short` within the release workflow.

## 2. Verify the live queue

- [x] 2.1 Verify the [PR gate](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19789), [main Quality](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19795) and [event-driven producer](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19800) for `.gitea/workflows/release.yml`. The full gates passed and the producer completed successfully for the checked commit.
- [x] 2.2 Verify the [scheduled check](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19802) in Gitea for `.gitea/workflows/release.yml`. Gitea ran the read-only history check at 06:00 UTC on the same revision. It returned prepare=false in 19 seconds and skipped the producer. The next check was scheduled for 08:00 UTC. The server scheduled-run contract passed four tests and the web UI transport contract passed eight.
