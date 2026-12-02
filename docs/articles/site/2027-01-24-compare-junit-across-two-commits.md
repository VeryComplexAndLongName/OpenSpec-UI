---
title: "Which tests changed since the target?"
summary: "Compare JUnit results for the current PR target and the reviewed commit, with linked OpenSpec scenarios beside each change."
cover: "cover.png"
cover_alt: "Two paper reports have mostly matching rows of colored markers. Two markers differ on the right."
---

A checkout branch changes session handling. The full suite has three red tests on the branch. Two were already red on the target branch. The reviewer wants to find the test that changed with this work.

## Import the two reports

Open the full PR comparison. Choose **Import JUnit Baseline**, select the target branch's JUnit XML and enter the full commit ID that produced it. Use the target commit displayed in PR Review. Then add the reviewed revision's report with **Import JUnit XML** or **Import CI JUnit Report**.

Workbench keeps the baseline separately. If the target advances, import a new baseline for that commit. The comparison shows both revisions and flags a report whose tested commit no longer matches.

## Follow a changed outcome back to the scenario

Open **JUnit changes since the target**. A testcase listed as passed to failed points to a new failure relative to the baseline. A failed to passed row shows a recovery. A testcase that drops out is marked absent, since the current report supplies no outcome for it.

The comparison uses the exact classname and test name. Where the change has a committed scenario mapping for that identity, the row shows the scenario too. In the checkout example, the reviewer can go straight to the session-expiry behavior and compare it with the requirement.

Two imports make it possible to review the change in results even when the branch and its target have many existing failures.

[Workbench review guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/review-junit-and-merge-readiness.md)
