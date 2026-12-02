## 1. Route the short quality checks

- [x] 1.1 Route the production dependency audit and authored changeset check to `ci-short` in `.gitea/workflows/quality.yml`.
- [x] 1.2 Parse the workflow and confirm those are its only changed job fields. Validate this OpenSpec change with `openspec validate route-workbench-short-checks --strict`.

The existing required Gitea gate verifies the amendment and both jobs before merge. The queue comparison is a separate operator follow-up after the pilot starts.
