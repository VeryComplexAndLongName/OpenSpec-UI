## Open a PR by link

Keep authoring and review mutations in the workspace review flow. The new
entry accepts a canonical HTTPS GitHub pull request URL. It asks only the
fixed GitHub public API host, drops query and fragment data, rejects redirects,
and caps response, file and patch sizes. Resolve the head and base, then
recheck their identity before presenting the report. Reuse the existing
check and scenario interpreters. Report unavailable or incomplete evidence
where GitHub does not return all results.

## Compare two releases

Resolve the selected local tags to commit IDs without changing the working
tree. Compare canonical specification files on those commits by capability
and exact requirement heading. Look for corresponding delta entries in
archives added or updated between the same commits. Show test associations
and committed verification notes as historical evidence. Keep the two
observations distinct: archive records can predate the selected release.

Both readers live in Core. The standalone server applies its existing
request auth and workspace policy, and the extension invokes Core directly.
Both hosts reuse the report and copy controls.

## Verification

Gitea Quality run 11182 passed on implementation head 6c6e238942f11a387b8926b66224319cc123e13f. The public GitHub reader accepts only the expected HTTPS PR route, strips the input query, and requests immutable comparison revisions through the fixed GitHub API. It rejects a moving PR. The release comparison resolves exact local tags and labels archived evidence as historical. The core suite, native contract checks, authenticated standalone Chromium journey, public PR #964, and local release tag comparison passed. The browser test waits for initial workspace reads to finish before removing its fixture.
