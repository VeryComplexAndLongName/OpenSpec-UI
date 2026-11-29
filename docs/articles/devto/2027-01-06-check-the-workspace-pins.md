---
title: "Find out why two workspaces behave differently"
published: false
description: "Use Diagnose Workspace to compare your OpenSpec version and instruction files with the team's checked-in settings."
tags: openspec, vscode, cli, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/check-the-workspace-pins/cover.jpg
canonical_url: https://openspec-ui.dev/articles/check-the-workspace-pins/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/check-the-workspace-pins/).*

Two teammates open the same repository. One is using the OpenSpec version documented by the team. The other starts with a different version and an older local copy of `AGENTS.md`. Before investigating a difference in agent behavior, it helps to know which parts of their setup differ.

Workbench can report these differences through the existing **Diagnose Workspace** action.

## Put the expected setup in the repository

Create `openspec/workbench-tools.json` with the exact OpenSpec CLI version, SHA256 fingerprints of instruction files, or both. Start with the files that matter for this workspace, such as `AGENTS.md` and `CLAUDE.md`. Use repository-relative paths and calculate each fingerprint from the reviewed text.

```json
{
  "openspecVersion": "1.13.2",
  "instructions": [
    {
      "path": "AGENTS.md",
      "sha256": "8ddb54826f913d306111ef8dbaea6f1be2c3745c188a864dc51c953edcfba5bf9"
    }
  ]
}
```

Use the team's actual version and calculate the actual fingerprint before committing this example. Workbench reads UTF-8 text, removes a UTF-8 BOM and compares with LF line endings. A regular Windows checkout with CRLF line endings and a Unix checkout can therefore agree on the same text.

## Compare what is installed with what was declared

In VS Code, run **Diagnose Workspace** from the Workspace view. From the terminal, run the same diagnosis for the checkout.

```sh
openspec-ui-cli diagnose workspace --cwd .
```

The report identifies an unavailable or different OpenSpec version and any pinned instruction file that is missing, unreadable or different. CLI users can add `--format json` to inspect the same findings in a script. The diagnosis is advisory and leaves the local installation and the checked-in declaration intact.

If the version and instruction checks agree, you can rule out those two causes and continue investigating the difference with the rest of the environment report. [Declaration format and fingerprint command](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/check-workspace-toolchain.md)
