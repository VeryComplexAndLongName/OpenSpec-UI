## 1. Share validation and the final gate

- [x] 1.1 Change the two runner labels in `.gitea/workflows/quality.yml` and inspect the diff. Document the assignments in `docs/migration/gitea.md`.
- [x] 1.2 Enforce runner selection, job limits and the gate condition in `scripts/gitea-ci.mjs` and `scripts/gitea-ci.test.mjs`. Run `node scripts/gitea-ci.mjs` and `node --test scripts/gitea-ci.test.mjs`.
- [x] 1.3 Run `openspec validate share-validation-gate --strict`.
- [x] 1.4 Update the server and CLI ws ranges and the locked package. Verify with `npm audit --package-lock-only --omit=dev --audit-level=high` and the required CI server tests.
- [x] 1.5 Record the affected deliveries in `.changeset/steady-websocket-frames.md` and verify the notes with `node scripts/check-changesets.mjs` and the manifest parser.

The required PR gate runs full verification. Record the real assignments and results before archiving.

## 2. Verify the live queue

- [x] 2.1 Verify the OpenSpec validation and quality gate assignments. In [Gitea Quality](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19639), dev-ci-openspec fetched the PR base and passed OpenSpec validation in 69 seconds. It ran the aggregate gate in 17 seconds after the last prerequisite passed. The production audit reported zero vulnerabilities after the ws update.
- [x] 2.2 Verify the aggregate gate and the full CI results. The web UI transport contract passed eight tests and the server scheduled-run contract passed four. The local policy checker, nine focused tests and strict change validation passed.
