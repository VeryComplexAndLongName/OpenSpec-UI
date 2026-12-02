---
title: "What still blocks the merge?"
published: false
description: "Read the current commit, required checks and local review findings together before handing off a pull request."
tags: openspec, codereview, git, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/what-still-blocks-the-merge/cover.png
canonical_url: https://openspec-ui.dev/articles/what-still-blocks-the-merge/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/what-still-blocks-the-merge/).*

The checkout fix is in your working copy. CI was green when you opened the pull request yesterday. A teammate asks whether the branch can merge now, after your latest correction.

## Start with the two commits

Open **Show PR Review**. The comparison identifies the commit you are reviewing and the published request. If your local head differs, the merge-readiness section points out that the remote evidence applies to a different commit. Publish the correction through your usual Git workflow and refresh the review.

## Read the reasons beside the evidence

Choose **Refresh PR checks**. Start in **Merge readiness**. You can see that a required check is waiting, that it has no result for this commit, or that a local finding needs a decision. Use **Open run** where a check has a link. When the forge provides a merge blocker, such as a draft request, the report shows it next to the other evidence.

In this example, the new revision is on the request but the browser job has no result. Open the forge to check the workflow trigger for the new push. If Workbench cannot verify part of the rules, it says which part is unknown.

Use **Copy PR summary** to hand the evidence to the next reviewer. The forge still applies its own rules when someone merges.

[Workbench review guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/review-junit-and-merge-readiness.md)
