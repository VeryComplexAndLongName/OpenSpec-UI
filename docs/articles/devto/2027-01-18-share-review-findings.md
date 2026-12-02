---
title: "Hand off PR Review findings in one comment"
published: false
description: "Preview and send a findings comment to the matching pull request or merge request, then update it as decisions change."
tags: openspec, codereview, git, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/share-review-findings/cover.png
canonical_url: https://openspec-ui.dev/articles/share-review-findings/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/share-review-findings/).*

You found that an expired session could reach checkout. The author fixed it, you verified the correction, and another reviewer is taking over the PR. They need the finding, its location and the commits behind the decision.

OpenSpec Workbench can put that handoff on the request as a comment. It works with GitHub and Gitea pull requests and GitLab merge requests, using your existing account access.

## Preview the handoff

Open PR Review at the commit you have published to the open request. Choose **Share Review Findings**. Workbench looks for the unique open request for the branch on the configured `origin` and checks that its head matches the commit you are reviewing.

The preview shows the account, request URL and comment text. A teammate can read which finding was fixed or verified, the relevant location and the recorded commits. Review the text before selecting **Send Review Findings**.

## Update the same comment as the review moves

If another finding is reopened later, update it in PR Review. Open a fresh preview and confirm again. Workbench updates the findings comment it created for your account on that request. Other reviewers can keep their own discussions alongside it.

If the branch moves or the findings change while the preview is open, refresh the review and create a fresh preview. The comment is a shared snapshot of the findings and their decisions. The complete review and its local history are still available in Workbench.

[Workbench guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/track-review-findings.md)
