---
title: "Compare requirements between two release tags"
published: false
description: "Read what a release added, changed or removed in its OpenSpec requirements, with links to the archived decisions and test associations."
tags: openspec, git, documentation, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/compare-requirements-between-release-tags/cover.png
canonical_url: https://openspec-ui.dev/articles/compare-requirements-between-release-tags/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/compare-requirements-between-release-tags/).*

A release is ready and you need to explain what changed for users. Several PRs touched checkout. One changed the wording of a requirement, another removed a rule, and many edits were implementation details. The release notes need to say what the two shipped versions promise.

**Compare Releases** in OpenSpec Workbench reads the canonical requirements at two Git tags. It records both resolved commits and lists additions, modifications and removals by capability and requirement heading.

## Use two tags from the same package

Open a repository with both release tags available locally. In standalone Workbench, choose the comparison icon beside **Try PR Review**. In VS Code, run **OpenSpec Workbench: Compare Releases** from the Command Palette.

Choose the older release as the base and the newer release as the target. For Workbench itself, use `openspec-ui-vscode@0.112.0` and `openspec-ui-vscode@0.113.0`. One addition in the report is the requirement for opening a public GitHub PR by link. Use **Copy Release Summary** to take the comparison into your release draft.

## Open the archive for the context

The report looks for relevant OpenSpec archive records in the compared commits. If an archive includes verification notes or JUnit testcase associations for the requirement, follow those references to understand how the change was checked. For a decision about shipping the newer tag today, check the CI run for its resolved commit separately. Archived evidence describes what the change recorded at the time.

Both selections must be local tags. Comparing them reads committed files and leaves your working tree alone. A requirement rename can appear as a removal and an addition because the comparison matches exact headings. Open the archived delta when the two entries look related.

[Try the tag comparison in the Workbench guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/61d37113e147a94926fc88b218a6d64d5951b1a8/docs/how-to/review-pr-links-and-compare-releases.md)
