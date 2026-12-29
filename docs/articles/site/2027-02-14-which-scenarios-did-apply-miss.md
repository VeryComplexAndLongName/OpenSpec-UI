---
title: "Which scenarios did Apply miss?"
summary: "Use the Pipeline report to spot missing JUnit links and stale results before the next stage."
cover: "cover.png"
cover_alt: "Three cards connect to two green test results and an empty amber slot."
---

A change to session handling adds two scenarios. A signed-in user can renew a session, and a user with an expired session must sign in again. The test suite passed yesterday. Then Apply changed the expiry check.

Before continuing to Verify, open the Pipeline run log. Look for **Apply scenarios**. OpenSpec Workbench reads added and modified scenarios from the working copy and looks for their test links in `scenario-tests.json`.

## Read the two gaps

The renewal scenario has a link to `SessionTests / renews a valid session`. The imported JUnit report contains a pass for that exact test. The working tree now has edits, so Pipeline counts that result as historical. The report shows the tested commit and whether the revision came from CI or a user declaration.

The expiry scenario has no link. Even if a test for expired sessions appears in the XML, Pipeline needs the association to tell which scenario it belongs to.

## Turn the report into work

Expand **Scenario follow-up** and select **Copy scenario tasks**. The first item identifies the test to rerun. The second identifies the scenario that needs a link. Paste the list into the review discussion or use it to plan the next pass.

In PR Review, select the exact class and test name for the expiry scenario. Preview and save the mapping, then commit it with the change. Run the tests on that revision and import the new JUnit report.

A scenario counts as passing when every linked test has a unique pass on clean HEAD. A skipped test still needs attention. A missing or ambiguous identity needs a closer look at the report. Pipeline leaves the decision to continue with the operator.
