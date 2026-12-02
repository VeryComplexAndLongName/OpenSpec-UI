# LinkedIn post: check-the-apply-boundary

Publish on 2027-01-15, three days after the site article on 2027-01-12.
Attach `docs/articles/site/check-the-apply-boundary/cover.png`.

## Post

Apply finished on a checkout change. Why did a session file change too?

OpenSpec Workbench now checks the files it observed during Pipeline Apply against the scope committed before the run. Open the run timeline to see the out-of-scope paths before you commit. Edits that were already in the worktree and stayed untouched are left out.

The article shows a small scope declaration and the diff I would inspect when a file falls outside it.

Read the article at https://openspec-ui.dev/articles/check-the-apply-boundary/
