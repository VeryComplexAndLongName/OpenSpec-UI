## 1. Share validation and the final gate

- [x] 1.1 Change the two runner labels in `.gitea/workflows/quality.yml` and inspect the diff. Document the assignments in `docs/migration/gitea.md`.
- [x] 1.2 Enforce runner selection, job limits and the gate condition in `scripts/gitea-ci.mjs` and `scripts/gitea-ci.test.mjs`. Run `node scripts/gitea-ci.mjs` and `node --test scripts/gitea-ci.test.mjs`.
- [x] 1.3 Run `openspec validate share-validation-gate --strict`.
- [x] 1.4 Update the server and CLI ws ranges and the locked package. Verify with `npm audit --package-lock-only --omit=dev --audit-level=high` and the required CI server tests.
- [x] 1.5 Record the affected deliveries in `.changeset/steady-websocket-frames.md` and verify the notes with `node scripts/check-changesets.mjs` and the manifest parser.

The required PR gate runs full verification. Record the real assignments and results before archiving.
