---
title: "Check a manual edit against the spec"
published: false
description: "Use the changed paths and line numbers to find requirements worth reviewing after a manual edit."
tags: openspec, git, vscode, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/check-a-manual-edit-against-the-spec/cover.png
canonical_url: https://openspec-ui.dev/articles/check-a-manual-edit-against-the-spec/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/check-a-manual-edit-against-the-spec/).*

A review of a hotfix often starts with a small diff. The line that matters might be a timeout constant. How do you find the requirement that describes it?

In OpenSpec Workbench, open **Find Spec Drift** from an active change. Leave the field blank for staged and unstaged tracked edits. Enter a full commit ID to compare that commit with its single parent.

## Follow one clue

Suppose an archived change declared `src/` in `change-scope.json` and modified the session expiry requirement. The report can point to `src/session.ts:42` and show that declaration next to the requirement. Open the patch at the indicated line. The code used to wait fifteen minutes and now waits five.

Read the requirement and check the boundary scenario. Does it promise a specific timeout? Does the test use the old value? Is the shorter timeout intentional?

Those answers determine your next step. A deliberate behavior change needs a matching specification change. A regression needs a code fix. A refactor that preserves behavior may need neither.

Check the unmatched files as well. A change without a declared scope can leave a gap in the report. The suggestions are review leads, and the report makes no edits to the specification.
