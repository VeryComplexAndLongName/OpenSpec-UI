# LinkedIn post: which-commit-did-junit-test

Publish on 2027-01-03, three days after the site article on 2026-12-31.
Attach `docs/articles/site/which-commit-did-junit-test/cover.jpg`.

## Post

The report is green. Then someone pushes a commit that changes the behavior it covered. The result still belongs to the earlier checkout.

In OpenSpec Workbench PR Review, **Import CI JUnit Report** reads a Gitea Actions run or a GitLab CI job. The job includes JUnit XML and the commit from the checkout it actually tested. Workbench checks that commit against the provider's metadata and keeps older outcomes marked historical.

The write-up includes the two files to export and the import steps.

Full write-up: https://openspec-ui.dev/articles/which-commit-did-junit-test/
