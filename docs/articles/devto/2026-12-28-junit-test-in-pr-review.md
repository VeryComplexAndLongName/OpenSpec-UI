---
title: "Link an OpenSpec scenario to the exact JUnit test"
published: false
description: "Find the JUnit testcase that exercises a scenario, preview its mapping and show the result in PR Review."
tags: openspec, testing, junit, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/junit-test-in-pr-review/cover.jpg
canonical_url: https://openspec-ui.dev/articles/junit-test-in-pr-review/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/junit-test-in-pr-review/).*

The checkout job is green. It includes a test for expired sessions and a test for missing sessions. A reviewer checking the requirement that checkout rejects expired sessions needs the result of one particular testcase.

An association with the CI job identifies where to look. An association with a testcase lets PR Review display the reported outcome next to the OpenSpec scenario.

## Find the testcase

Open **PR Review** and import a JUnit XML report. For a local XML file, **Import JUnit XML** asks for the full tested commit ID. Workbench labels that revision as user-declared. You can also import a CI artifact from Gitea or GitLab when the repository publishes the required files.

Choose **Link scenario to JUnit test**. Select the **Expired session** scenario and search for `SessionTests` or the testcase name. The pair of JUnit attributes `classname` and `name` identifies the test. If the suite contains two entries with the same identity, the picker leaves that identity out. Give parameterized cases distinct names if you need to map them individually.

## Review the mapping before saving

Open the preview and check that **Expired session** is associated with `SessionTests / rejects an expired session`. Choose **Save Test Mapping** and commit `scenario-tests.json` beside the proposal. PR Review reads the mapping from the reviewed commit, so reopen it after committing.

Read **Scenario test results (JUnit)** for the testcase outcome and the tested revision. A missing testcase means the selected report contains no result for it. An older report can still help you find the test name, and the result remains marked historical. Once the mapping is in a new commit, import evidence for that revision to show a current result.

Use **Copy PR summary** to hand the reviewer the scenario, testcase and qualified result in one place. The mapping records the team's intended coverage. The linked test remains the place to check its assertions. [Scenario test guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/link-scenarios-to-tests.md)
