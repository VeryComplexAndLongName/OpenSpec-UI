---
title: "Which checkout will OpenSpec use?"
summary: "See the planning path for your current worktree before you apply or archive a change in a shared OpenSpec Store."
cover: "cover.png"
cover_alt: "Specification sheets connect to two blue trays. Light highlights the upper tray."
---

Two agents are working on checkout changes in separate Git worktrees. Both projects name the planning Store `team-plans`. One agent is changing how invalid postal codes are handled, and the other is changing the delivery estimate. Before either agent starts, check which copy of the planning files belongs to its worktree.

OpenSpec Workbench 0.114.0 adds **Current planning checkout** to **Show OpenSpec Locations**. It shows the path chosen by the installed OpenSpec CLI for the workspace you opened.

## Check the path in each worktree

Open the code worktree for the postal-code change. Choose **Show OpenSpec Locations** in the standalone Workspace panel or the VS Code Workspace view. In VS Code, select **Show planning checkout, stores and worksets**.

Look at **Current planning checkout**. A local project shows its repository root. A shared Store shows the registered checkout. A dedicated Store shows the checkout bound to this worktree.

For example, the postal-code worktree could show **Dedicated Store checkout (team-plans)** at `/work/plans/postal-code`. Open the delivery-estimate worktree and repeat the check. It might show the same Store name at `/work/plans/delivery-estimate`. **Registered stores** still lists the shared registration. When you select a Store to browse its specs, the catalog also shows the path the CLI actually read.

## If the planning checkout is unavailable

A moved or missing checkout can break a dedicated binding. If Workbench reports a problem, run `openspec context --json` in the affected code worktree to see the CLI diagnosis. Resolve the binding with the upstream OpenSpec tools, then reopen **Show OpenSpec Locations** and check the path again.

For a change whose planning files live in a separate Store, use the upstream OpenSpec workflow to apply or archive it. Check the planning path first so you know which checkout holds the relevant `openspec/changes` and `openspec/specs` folders.

[Workbench guide to planning checkouts](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/b8dd4e037726eb6a57753456ff1b7b3a5c34510b/docs/how-to/check-the-openspec-planning-checkout.md)
