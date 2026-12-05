# Review a public PR or compare release tags

## Open a pull request by link

In the browser, choose the link icon next to **Try PR Review**. In VS Code,
choose **OpenSpec Workbench: Open PR Review Link** from the Command Palette. Paste a
public GitHub pull request URL and open its report. Use **Copy PR summary**
to copy the published head, base, available file comparison, and evidence.
The report reads the public GitHub API and uses no checkout or GitHub token.
Private repositories and links from GitLab or Gitea require a local PR
Review workflow. Large PRs and unavailable GitHub checks can leave some
evidence incomplete.

## Compare two releases

In the browser, choose the comparison icon next to **Try PR Review**. In
VS Code, choose **OpenSpec Workbench: Compare Releases**. Select the base tag first
and the target tag second. Both tags must exist locally. The report shows
the exact commits, added, modified, and removed requirements, and matching
archives between the commits. Pick **Copy Release Summary** to reuse it.
An archived JUnit association or verification note describes historical
evidence for the change. Review the release CI separately for checks run
against the target commit.
