## 1. Review by link

- [x] 1.1 Resolve and read a bounded, revision-qualified report from a public GitHub PR URL.
- [x] 1.2 Open the report from standalone and VS Code, with copy support and clear unavailable evidence.

## 2. Compare releases

- [x] 2.1 List local tags and compare committed requirements and archive evidence.
- [x] 2.2 Show the tag selection and copyable report in both hosts.

## 3. Verification

- [x] 3.1 Check URL restrictions, changed PR heads, exact verification evidence, tag resolution and archive provenance.
- [x] 3.2 Cover the authenticated REST and native contracts, run targeted smoke checks and validate OpenSpec and release notes.

## Verification

- Core tests cover immutable PR revisions, missing check results, incomplete files, and exact local tag and archive evidence.
- The public GitHub PR #964 was opened through the reader with its published head and a text diff.
- Browser smoke covers authenticated route boundaries, report selection, and copying both summaries. Native tests cover the command vocabulary and asks-first registration.

Full verification passed in Gitea Quality run 11182 on implementation head 6c6e238942f11a387b8926b66224319cc123e13f.
