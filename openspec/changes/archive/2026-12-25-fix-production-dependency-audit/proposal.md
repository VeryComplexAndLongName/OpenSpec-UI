# Resolve the production HTML dependency audit

## Why

The audit on PR #55 found eight high-severity findings in the HTML dependency tree. The risk concerns external pages parsed by the web research tools. ADR 0001 keeps the extraction logic in Core.

## What Changes

Use the DOM implementation already used by Turndown to extract page content. Align the CLI distribution with Core. Preserve the existing network and content restrictions.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-research`: retain safe HTML extraction and exclude the affected parser chain from production.

## Impact

Core, the CLI bundle and the two Workbench hosts. No protocol or settings changes.

## Changelog

Affected deliveries: openspec-ui-vscode, @openspec-ui/server and @openspec-ui/cli.

- Web research now uses a different HTML parser to avoid vulnerable dependencies while retaining article text, metadata and Markdown tables.

## Verification

Gitea run 17699 for PR #56 passed, including packages/server/src/scheduled-runs-contract.test.ts (four HTTP contract tests). No protocol changes. See [task evidence](tasks.md). No unresolved risks were identified in the checked scope.
