# LinkedIn post: repair-the-junit-link

Publish on 2027-01-18, three days after the site article on 2027-01-15.
Attach `docs/articles/site/repair-the-junit-link/cover.png`.

## Post

A scenario heading changed during review. Its JUnit testcase still checks the same behavior, but the old mapping cannot find the new heading.

In OpenSpec Workbench, open PR Review and choose Repair JUnit Mapping. Pick the old row and its new scenario, review the diff and commit the mapping. The exact test identity is preserved. An older report still shows the commit that actually ran.

The walkthrough uses a session expiry scenario to show how the repair works.

Read the article at https://openspec-ui.dev/articles/repair-the-junit-link/
