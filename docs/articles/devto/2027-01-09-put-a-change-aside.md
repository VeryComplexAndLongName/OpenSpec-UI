---
title: "Put an OpenSpec change aside without losing its history"
published: false
description: "Defer or cancel a change from the Pipeline, record the reason and restore it when work should resume."
tags: openspec, workflow, devtools, git
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/put-a-change-aside/cover.jpg
canonical_url: https://openspec-ui.dev/articles/put-a-change-aside/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/put-a-change-aside/).*

The checkout proposal depends on a new address API. The supplier has postponed its release. Leaving the proposal on the active Pipeline makes it look ready for the next sprint, while deleting it would lose the decisions the team has already made.

Workbench gives the proposal a separate place to wait.

## Record why the work is on hold

On the change's Pipeline card, open **Set Change Disposition**. Choose **Deferred** and enter a reason, such as "Waiting for address API v2." If the work is superseded, choose **Cancelled** and record which proposal replaces it.

The change moves to **Deferred and cancelled changes**. The reason stays visible there, and the decision history stays beside the proposal in `workbench-disposition.json`. The artifacts, branch and worktree are preserved. A change that depends on this proposal still has an unresolved dependency.

Commit the disposition file on the branch that owns the change to share the decision. A committed disposition also lets the automatic archive pass see that the change has been put aside. Deferred and cancelled proposals keep their proposed requirements outside the accepted specifications.

## Bring the work back when it is ready

When address API v2 is available, open the action from the deferred row, choose **Active** and record why the work can resume. The same change returns to the active Pipeline with its planning files. Review the history from the disposition action to see the earlier decision and the reason for restoring it.

This is useful for projects that revisit plans as dependencies, timing and priorities change. A reviewer can see what the team decided before deciding whether to run the work again. [Pipeline disposition guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/set-change-disposition.md)
