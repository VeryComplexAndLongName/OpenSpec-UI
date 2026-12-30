## 1. Share browser and extension checks

- [x] 1.1 Verify the Playwright image and run a Chromium and Xvfb smoke check on Dev with the existing job limits.
- [x] 1.2 Change only the two runner labels in `.gitea/workflows/quality.yml` and check the diff. Document the prerequisites in `docs/migration/gitea.md`.
- [x] 1.3 Enforce the shared runner policy and unchanged container bounds in `scripts/gitea-ci.mjs` and `scripts/gitea-ci.test.mjs`. Run `node scripts/gitea-ci.mjs` and `node --test scripts/gitea-ci.test.mjs`.
- [x] 1.4 Run `openspec validate share-browser-checks --strict`.

The required PR gate runs full verification. Record the real assignments and results before archiving.
