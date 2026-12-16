---
title: "Which checkout will OpenSpec use?"
published: false
description: "Check the actual planning path for your Git worktree before an OpenSpec skill applies or archives a change."
tags: openspec, git, vscode, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/check-your-openspec-store-checkout/cover.png
canonical_url: https://openspec-ui.dev/articles/check-your-openspec-store-checkout/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/check-your-openspec-store-checkout/).*

Two Git worktrees can point to the same OpenSpec Store name and have separate planning checkouts. That matters when two agents edit requirements in parallel. Before Apply or Archive, check the actual path associated with your worktree.

In OpenSpec Workbench 0.114.0, open **Show OpenSpec Locations** from the Workspace view. In VS Code, choose **Show planning checkout, stores and worksets**. In standalone, the panel opens the report directly.

**Current planning checkout** identifies the root selected by OpenSpec. For example, the Store `team-plans` can resolve to `/work/plans/postal-code` in one worktree and `/work/plans/delivery-estimate` in another. A project with a shared checkout shows the registered path.

If a dedicated checkout is missing, the view shows the diagnosis alongside the catalog. Run `openspec context --json` in the affected worktree for more detail. Reopen the view after fixing the binding. Use the upstream OpenSpec skill for Apply or Archive when the change lives in a separate planning repository.

[Workbench guide to planning checkouts](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/b8dd4e037726eb6a57753456ff1b7b3a5c34510b/docs/how-to/check-the-openspec-planning-checkout.md)
