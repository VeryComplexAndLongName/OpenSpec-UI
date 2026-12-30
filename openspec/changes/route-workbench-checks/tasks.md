## 1. Share eligible checks

- [x] 1.1 Route the build and dependency review in `.gitea/workflows/quality.yml` and add the shared label to `.gitea/runner/config.yaml`.
- [x] 1.2 Enforce the label boundaries in `scripts/gitea-ci.mjs` and `scripts/gitea-ci.test.mjs`. Run `node scripts/gitea-ci.mjs` and `node --test scripts/gitea-ci.test.mjs`.
- [x] 1.3 Run `openspec validate route-workbench-checks --strict` and inspect the workflow diff.
- [x] 1.4 Document the shared label and automatic tool cache in `docs/migration/gitea.md` and compare the instructions to the live runner declarations and Docker job logs.

The required PR gate runs full verification. Record the live runner assignment and gate results before archiving.
