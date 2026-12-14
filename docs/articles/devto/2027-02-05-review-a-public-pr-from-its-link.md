---
title: "Review a public PR from its link"
published: false
description: "Open a public GitHub pull request in Workbench and see the evidence for its published commit without cloning the repository."
tags: openspec, github, codequality, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/review-a-public-pr-from-its-link/cover.png
canonical_url: https://openspec-ui.dev/articles/review-a-public-pr-from-its-link/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/review-a-public-pr-from-its-link/).*

Someone sends you a pull request link and asks whether the proposed checkout behavior has been tested. The Files changed tab shows the edit. The Checks tab shows results. The review question is which scenario those results cover, and which commit they belong to.

OpenSpec Workbench 0.113.0 can read a public GitHub pull request by URL. You can do the first review pass without cloning the repository or preparing a worktree.

## Open the published review

In standalone Workbench, choose the link icon beside **Try PR Review**. In the VS Code Command Palette, run **OpenSpec Workbench: Open PR Review Link**. Paste a public `https://github.com/owner/repo/pull/42` URL.

Start with **Published head** and **Base**. The report names both commits and can also show the merge base used for the diff. The changed file list and available patches give you the concrete scope of the review. Under **OpenSpec changes and scenario evidence**, look for the requirement and its linked check if the PR declares one.

## Read the result before drawing a conclusion

Suppose a changed delta has a scenario about rejecting a blank postal code. It names a checkout integration check. Read that check beside the scenario and compare its commit with the published head. If the scenario has no association, the passing checkout check elsewhere in the report leaves the scenario's coverage open. If a named check has no result on this commit, its outcome is still unknown.

Workbench rejects the comparison if the PR head or base changes during the read. Open the link again after a push and use **Copy PR summary** to carry the current revisions and observed evidence into your review notes. The pasted link opens a read-only report. For review findings that need to be recorded or shared, use the workspace PR Review workflow.

The link workflow uses the public GitHub API. Some large PRs have incomplete patches or file lists, and some checks are unavailable. Use the report's limits and evidence messages to decide what to inspect next.

[Open by link in the Workbench guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/61d37113e147a94926fc88b218a6d64d5951b1a8/docs/how-to/review-pr-links-and-compare-releases.md)
