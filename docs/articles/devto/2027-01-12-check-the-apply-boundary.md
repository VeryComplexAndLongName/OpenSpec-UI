---
title: "Check what Apply changed before you commit"
published: false
description: "Compare the files touched during Pipeline Apply with the scope you committed before the run."
tags: openspec, devtools, git, workflow
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/check-the-apply-boundary/cover.png
canonical_url: https://openspec-ui.dev/articles/check-the-apply-boundary/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/check-the-apply-boundary/).*

An agent is updating the checkout flow. The change allows edits under `src/checkout/` and in `tests/checkout.test.ts`. Apply finishes, and its run timeline also lists `src/session.ts`. That edit may be necessary. Reading it before the next stage gives you a chance to decide whether it belongs with checkout.

## Set the boundary before Apply

Commit `change-scope.json` beside the OpenSpec proposal before you start the Pipeline run.

```json
{
  "paths": [
    "src/checkout/",
    "tests/checkout.test.ts"
  ]
}
```

A trailing slash includes files beneath that directory. An exact path includes just that file. Workbench also allows the change's own planning directory. The declaration from the starting commit supplies the scope for the whole Apply stage, so an agent edit to the declaration during Apply has no effect on that run's comparison.

## Read the advisory in the run timeline

After Apply, open the run output in the standalone app or VS Code. Workbench compares the files captured before and after the stage and lists paths outside the scope. An existing edit that Apply left untouched stays out of the report. A new unignored file or a deletion can appear in it.

Open the worktree diff for any unexpected path. In this example, you can keep the session edit with checkout if the proposal calls for it, or move it to a separate change. The advisory leaves the Pipeline running and the decision with you.

The timeline also tells you when the checkpoint skipped files or could not support a comparison. Ignored files, symlinks and permission-only changes are outside its coverage. The result describes changes in that time window, which may include edits from another process.

[Scope guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/review-change-scope.md)
