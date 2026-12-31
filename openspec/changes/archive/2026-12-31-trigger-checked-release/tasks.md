## 1. Trigger checked preparation

- [x] 1.1 Change the triggers and job guard in `.gitea/workflows/release.yml` and document the schedule in `docs/migration/gitea.md`.
- [x] 1.2 Check the trigger, guard and serialization in `scripts/check-publish-workflow.mjs` and `scripts/check-publish-workflow.test.mjs`. Run `node scripts/check-publish-workflow.mjs` and `node --test scripts/check-publish-workflow.test.mjs scripts/mirror-tested-release.test.mjs`.
- [x] 1.3 Run `openspec validate trigger-checked-release --strict` and inspect the release workflow diff.

The full PR gate runs in CI. Verify the main event and recovery schedule before archiving.

## 2. Verify the live queue

- [x] 2.1 Verify the main Quality event and the recovery schedule. The [hourly run](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19698) found Quality still running and made no release write. [Main Quality](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19692) finished at 08:00:36 UTC. The [event-driven producer](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19700) started in the same second and retained the manifest in 29 seconds. Gitea scheduled the next recovery for 09:00 UTC.
- [x] 2.2 Verify the aggregate gate and the full CI results. The web UI transport contract passed eight tests and the server scheduled-run contract passed four. The local policy checker, 24 focused tests and strict change validation passed.
