## 1. Trigger checked preparation

- [x] 1.1 Change the triggers and job guard in `.gitea/workflows/release.yml` and document the schedule in `docs/migration/gitea.md`.
- [x] 1.2 Check the trigger, guard and serialization in `scripts/check-publish-workflow.mjs` and `scripts/check-publish-workflow.test.mjs`. Run `node scripts/check-publish-workflow.mjs` and `node --test scripts/check-publish-workflow.test.mjs scripts/mirror-tested-release.test.mjs`.
- [x] 1.3 Run `openspec validate trigger-checked-release --strict` and inspect the release workflow diff.

The full PR gate runs in CI. Verify the main event and recovery schedule before archiving.
