# Check the OpenSpec planning checkout

When a code repository shares planning with other repositories, OpenSpec can use a dedicated Store checkout for each code worktree. Two worktrees can use the same Store name and different planning paths.

1. Select the code workspace or worktree that you intend to use.
2. Open **Show OpenSpec Locations** in the standalone Workspace panel or the VS Code Workspace view. In VS Code, choose **Show planning checkout, stores and worksets**.
3. Check **Current planning checkout**. A local project shows its repository root. A shared Store shows the registered checkout. A dedicated Store shows the actual path bound to this worktree.
4. Before using an upstream OpenSpec skill to apply or archive a change, verify that it will operate on the expected planning checkout. Its `openspec/changes` and `openspec/specs` folders contain the artifacts that OpenSpec reads or updates.

**Registered stores** lists the machine's registrations. When you select a Store, check **Catalog checkout** in standalone or the path at the top of the VS Code catalog. The CLI may resolve that request to the dedicated checkout.

If OpenSpec reports an unavailable binding, run `openspec context --json` in that code workspace for the full diagnosis. Manage the binding with the upstream [Stores guide](https://openspec.dev/docs/stores#using-stores-with-git-worktrees). Workbench reports locations without creating, changing, or removing bindings. Workbench Pipeline and Archive Preview operate on their repo-local artifacts. Use the upstream OpenSpec workflow for a change that lives in a separate planning repository.

## Refresh the upstream skills

Use OpenSpec 2.4.1 or later for dedicated checkouts. Run `openspec update --dry-run` to review skill changes, then `openspec update` when you are ready. In Codex, invoke `$openspec` to select an upstream workflow from a plain-language request. [OpenSpec skill updates](https://github.com/Fission-AI/OpenSpec/releases/tag/v2.4.1).

## Offer a release note after archive

Upstream Lifecycle Actions can offer a draft after your agent completes its archive workflow. Add this optional action to the `openspec/config.yaml` that holds the change. Use the Store's config if planning lives there.

```yaml
lifecycle:
  actions:
    draft-release-note:
      title: Draft a release note for the archived change
      instructions: |
        Read the archived proposal and its verification notes.
        Draft a short user-facing release note in the current conversation.
  triggers:
    - on: change.archive.completed
      action: draft-release-note
      mode: suggest
```

Inspect the configured action with `openspec lifecycle actions`. The updated upstream archive skill offers the draft and waits for your answer. [Lifecycle Actions](https://openspec.dev/docs/lifecycle-actions).
