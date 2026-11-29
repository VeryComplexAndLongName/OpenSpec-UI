---
title: "Follow a review finding through the fix"
published: false
description: "Record the file, correction commit and verification note for an individual finding in PR Review."
tags: openspec, codereview, git, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/follow-a-review-finding/cover.jpg
canonical_url: https://openspec-ui.dev/articles/follow-a-review-finding/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/follow-a-review-finding/).*

A reviewer finds that an expired session can reach checkout through a redirect. Two commits arrive later in the day. One changes the route guard and the other refactors the tests. A second reviewer needs to know which commit fixed the behavior and what was checked after it landed in the branch.

An individual finding in PR Review keeps those decisions together.

## Record the original observation

Choose **Edit Review Findings** and describe the behavior you observed. Add `src/session.ts:42` if it helps the next reviewer find the code. Workbench records the commit being reviewed. A useful observation is specific enough to recheck, such as "An expired session reaches the checkout route after a redirect."

## Record the correction and verify it

Commit the correction, reopen PR Review on that commit, choose the finding and set it to **fixed**. Write a short note about what changed. Workbench records the correction commit and requires it to follow the revision where the finding was recorded.

When you have checked a revision containing the correction, choose **verified** and enter what you checked. For example, "The JUnit case that follows the redirect with an expired session passed on this commit." The review shows the correction commit, the verification commit and the note. At a newer reviewed revision, the earlier verification is marked historical.

Use **dismissed** with a reason if the observation turns out to apply only to a test fixture. Reopen it with a note if it needs another pass.

## Hand off the evidence

Findings live in the local Git repository and are available across its linked worktrees. **Copy PR summary** includes them when you need to tell a teammate what was fixed and what still needs review. The status is a record of the review decision, and the ordinary PR checks continue to supply their own results. [Findings guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/track-review-findings.md)
