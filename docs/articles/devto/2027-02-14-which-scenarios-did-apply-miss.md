---
title: "Which scenarios did Apply miss?"
published: false
description: "Use the Pipeline report to spot missing JUnit links and stale results before the next stage."
tags: openspec, git, vscode, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/which-scenarios-did-apply-miss/cover.png
canonical_url: https://openspec-ui.dev/articles/which-scenarios-did-apply-miss/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/which-scenarios-did-apply-miss/).*

Suppose your last JUnit run was green. The agent then changed the session expiry check and added a scenario for a user whose token expired during checkout.

What can you say about that new scenario at the next Pipeline checkpoint?

## Read the report after Apply

In OpenSpec Workbench, find **Apply scenarios** in the run log. It reads added and modified scenarios from the active change. For each one it looks up the test identities in `scenario-tests.json` and checks the latest imported JUnit report.

For example, the renewal scenario links to `SessionTests / renews a valid session`. The report has a pass for that testcase, but the working tree has changed. That result is historical. Check the tested commit in the report before using the result in a review.

The new expiry scenario is unlinked. You can have a test for it in the XML and still need to record the association.

## Make the next pass specific

1. Expand **Scenario follow-up** and use **Copy scenario tasks**.
2. In PR Review, find the expired-session testcase by class and name. Preview the association and choose **Save Test Mapping**.
3. Commit the mapping with the implementation and run the tests on the new revision. Import the report for that commit.

When you review the evidence, look at every linked test. A duplicate identity is ambiguous, a skipped test needs a run, and an absent testcase may point to a different suite or a renamed test.

The Apply report is advisory. You can continue to Verify with a short list of questions for the next run.
