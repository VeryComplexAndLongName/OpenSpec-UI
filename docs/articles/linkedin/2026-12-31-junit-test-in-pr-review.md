# LinkedIn post: junit-test-in-pr-review

Publish on 2026-12-31, three days after the site article on 2026-12-28.
Attach `docs/articles/site/junit-test-in-pr-review/cover.jpg`.

## Post

A checkout CI job can be green while the reviewer still has to dig for the expired-session testcase.

OpenSpec Workbench can show that single JUnit result next to its scenario. Import the report, search for the testcase in PR Review, preview the association, then save and commit scenario-tests.json. Copy PR summary includes the test result and the revision it came from.

The example shows how to distinguish a current result from a historical one and why duplicate testcase names need attention.

Full write-up: https://openspec-ui.dev/articles/junit-test-in-pr-review/
