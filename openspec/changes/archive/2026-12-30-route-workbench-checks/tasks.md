## 1. Share eligible checks

- [x] 1.1 Route the build and dependency review in `.gitea/workflows/quality.yml` and add the shared label to `.gitea/runner/config.yaml`.
- [x] 1.2 Enforce the label boundaries in `scripts/gitea-ci.mjs` and `scripts/gitea-ci.test.mjs`. Run `node scripts/gitea-ci.mjs` and `node --test scripts/gitea-ci.test.mjs`.
- [x] 1.3 Run `openspec validate route-workbench-checks --strict` and inspect the workflow diff.
- [x] 1.4 Document the shared label and automatic tool cache in `docs/migration/gitea.md` and compare the instructions to the live runner declarations and Docker job logs.

The required PR gate runs full verification. Record the live runner assignment and gate results before archiving.

## 2. Verify the live queue

- [x] 2.1 Verify the shared registration and both assignments in [Gitea Quality](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19480). The Dev runner started the build after three seconds and completed it in 11 minutes 28 seconds. The dedicated runner completed dependency review while the build was still running. Both artifacts were uploaded.
- [x] 2.2 Verify the aggregate gate and the full CI results. The web UI transport contract passed eight tests and the server scheduled-run contract passed four. The local policy checker, eight focused CI tests and strict change validation passed.
