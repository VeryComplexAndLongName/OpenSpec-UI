# HTML extraction

## Context

The latest Cheerio release still depends on the affected packages. Turndown already uses the Domino DOM implementation in Node.

## Goals

Keep the existing Markdown contract and clear production audit findings.

## Non-Goals

No changes to network access, tool permissions or unrelated development tooling.

## Decisions

Use Domino directly with fixed selectors and DOM operations. Reject a Cheerio upgrade because it retains the affected dependencies. Reject forced transitive versions because they cross incompatible ranges. Keep the existing table conversion logic.

## Risks / Trade-offs

DOM implementations can interpret malformed HTML differently. Check metadata, content selection, nested tables and script removal with local fixtures. The document is parsed without executing scripts or loading resources.

## Verification

Gitea run 17699 for PR #56 passed, including packages/server/src/scheduled-runs-contract.test.ts (four HTTP contract tests). No protocol changes. See [task evidence](tasks.md). No unresolved risks were identified in the checked scope.
