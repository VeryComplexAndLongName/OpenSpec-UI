---
title: "Find the change behind a requirement"
published: false
description: "Open a canonical requirement and find the active proposals, archived changes and scenario links that refer to its exact heading."
tags: openspec, documentation, git, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/find-a-requirements-history/cover.png
canonical_url: https://openspec-ui.dev/articles/find-a-requirements-history/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/find-a-requirements-history/).*

A canonical checkout requirement says that an expired session returns the customer to sign-in. You need to change what happens to the cart. Before touching the requirement, you want to find the proposal that set the current behavior and any active work that also changes it.

## Start in Specs

In **Specs**, choose **Show Requirement History** on the canonical capability and select its requirement heading. The report shows its source file and scenarios. It then lists active and archived deltas in this checkout that name the same requirement in that capability.

Check matching active changes before opening a related proposal. An archived entry can show the commit that introduced its delta and a link to the PR when the available Git history identifies it. In VS Code, choose **Open Requirement Source** to open the canonical requirement or a matching delta at its heading.

## Use the scenario associations

An archived delta can include a JUnit mapping beside the proposal. The history shows relevant testcase names when that mapping identifies the same scenario. This gives you a place to start looking for the behavior that changes with cart restoration.

The search uses exact capability and requirement headings. If the heading was renamed, inspect the related delta or commit to follow the older wording. A shallow checkout can limit the introducing commit information.

[Workbench review guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/review-junit-and-merge-readiness.md)
