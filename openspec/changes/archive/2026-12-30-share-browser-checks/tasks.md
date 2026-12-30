## 1. Share browser and extension checks

- [x] 1.1 Verify the Playwright image and run a Chromium and Xvfb smoke check on Dev with the existing job limits.
- [x] 1.2 Change only the two runner labels in `.gitea/workflows/quality.yml` and check the diff. Document the prerequisites in `docs/migration/gitea.md`.
- [x] 1.3 Enforce the shared runner policy and unchanged container bounds in `scripts/gitea-ci.mjs` and `scripts/gitea-ci.test.mjs`. Run `node scripts/gitea-ci.mjs` and `node --test scripts/gitea-ci.test.mjs`.
- [x] 1.4 Run `openspec validate share-browser-checks --strict`.

The required PR gate runs full verification. Record the real assignments and results before archiving.

## 2. Verify the live queue

- [x] 2.1 Verify the shared image, browser and extension assignments. In [Gitea Quality](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/19524), dev-ci-openspec ran all 23 VS Code integration tests in a 5 GiB job and uploaded the VSIX in 6 minutes 19 seconds. It took the 4 GiB browser job in the same second and finished all 39 tests in 5 minutes 45 seconds. Both jobs used two CPUs and disabled swap.
- [x] 2.2 Verify the aggregate gate and the full CI results. The web UI transport contract passed eight tests and the server scheduled-run contract passed four. The local policy checker, nine focused tests and strict change validation passed.
