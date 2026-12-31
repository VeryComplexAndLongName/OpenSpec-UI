## 1. Share validation and the final gate

- [x] 1.1 Change the two runner labels in `.gitea/workflows/quality.yml` and inspect the diff. Document the assignments in `docs/migration/gitea.md`.
- [x] 1.2 Enforce runner selection, job limits and the gate condition in `scripts/gitea-ci.mjs` and `scripts/gitea-ci.test.mjs`. Run `node scripts/gitea-ci.mjs` and `node --test scripts/gitea-ci.test.mjs`.
- [x] 1.3 Run `openspec validate share-validation-gate --strict`.

The required PR gate runs full verification. Record the real assignments and results before archiving.
