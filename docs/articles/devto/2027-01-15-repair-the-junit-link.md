---
title: "Keep a JUnit link when a scenario is renamed"
published: false
description: "Repair an unresolved test mapping in PR Review while keeping the original testcase identities and report revision."
tags: openspec, testing, devtools, git
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/repair-the-junit-link/cover.png
canonical_url: https://openspec-ui.dev/articles/repair-the-junit-link/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/repair-the-junit-link/).*

A change has a scenario called "Expired session". Its JUnit mapping points to `SessionTests` and the testcase `rejects an expired session`. During review the scenario becomes "Expired session returns to sign-in". The new wording is clearer, and the same test still applies.

Workbench uses the actual requirement and scenario headings to resolve a mapping. In PR Review, the previous mapping now appears as unresolved. Test results for the other scenarios remain visible while you repair it.

## Point the existing mapping at the current heading

1. Open PR Review on the commit with the renamed scenario.
2. In the JUnit section, choose **Repair JUnit Mapping**.
3. Pick the old mapping and then "Expired session returns to sign-in".
4. Read the proposed diff and choose **Save Test Mapping**. Commit the resulting `scenario-tests.json` with the change.

Workbench moves the exact testcase class and name to the selected scenario. If that testcase is already linked to the target, the repair keeps a single association. The saved file is ready for review in Git.

## Keep the tested revision visible

You can make the repair before importing another report. If your current report is from the commit before the rename, its outcomes still belong to that earlier commit. To show results for the reviewed revision, import a report that was generated on that revision.

Use the same flow after renaming a requirement. When a scenario was removed or its behavior changed, read the delta and testcase before deciding whether another scenario should inherit the link.

[Workbench guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/link-scenarios-to-tests.md)
