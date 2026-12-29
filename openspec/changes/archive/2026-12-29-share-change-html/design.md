## Decisions

Read only the planning documents and filter decisions using the existing parser. Escape the content into a standalone page with a restrictive policy. Reject raw HTML and remote resources to avoid executing repository content. Use scope declarations and delta headings for candidate selection, rather than guessing from keywords. The read-only actions add showChangeBrief, findSpecDrift, an optional commit input and a brief answer. Existing actions remain compatible. Save only on explicit request.

## Non-Goals

No automatic edits to user specifications or changes to approval gates.

## Risks / Trade-offs

Treat repository text as untrusted. Cap input and display sizes and report incomplete results explicitly. Verify both delivery paths through their shared contract.

## Verification

Gitea Quality run 19058 passed on the reviewed implementation head. The targeted checks and test coverage are recorded in tasks.md.
Strict canonical validation found the same 12 pre-existing warnings before and after synchronization.
