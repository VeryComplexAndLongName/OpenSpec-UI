# Review files outside a change's declared scope

## Share a planning brief

From an active change's actions choose **Show Change Brief**. In standalone
choose **Save Change Brief**. In VS Code select a file in the save dialog.
Open the HTML file offline to review the proposal, design, delta specs and
unanswered operator questions. It is a snapshot of the working copy. Review
the content for confidential details before sharing it. Export again after edits.

## Check manual edits

Choose **Find Spec Drift**. Leave the revision blank for staged and unstaged
tracked edits against HEAD, or enter a full commit ID to compare it with its
single parent. The report uses the selected revision's declared scopes and
delta headings. For local edits it also reads the selected change's working files.

If a previous change declared `src/auth/` and modified the Session expires
requirement, an edit to `src/auth/session.ts` points back to that requirement.
Read the indicated line and check the intended behavior. The first changed
line is shown per file, with the old line for a deletion. A matching directory
is a review clue. The report skips untracked files and binary data, and it
cannot identify requirements that lack a matching declaration.

Commit `change-scope.json` beside the proposal before implementation:

```json
{
  "paths": [
    "src/auth/",
    "tests/auth.test.ts",
    ".changeset/"
  ]
}
```

Open **Show PR Review** from the change's working directory. **Declared change scope** lists committed paths outside the declaration for the same head and comparison base as the displayed diff. **Copy PR summary** preserves the result and its qualifications in both the standalone app and VS Code.

An exact path allows one file. A trailing slash allows descendants of that directory, so `src/auth/` does not allow `src/authentication.ts`. Matching follows case-sensitive Git paths, including on Windows. Both paths of a rename are checked. Files inside this change's own `openspec/changes/<id>/` directory are included implicitly; other changes and the main specifications need explicit paths. An empty `paths` array allows only the change's own planning directory.

Use repository-relative forward-slash paths. Absolute paths, drive prefixes, backslashes, control characters, empty or dot/dot-dot segments, glob syntax and duplicate entries are refused. The file is limited to 64 KiB, 256 entries and 500 characters per entry. A missing or invalid file means scope is unknown, not that there were no unexpected edits. Up to 30 outside paths are displayed with the complete count.

When the declaration is new or changed since the comparison base, review that diff too. Expanding the declaration does not establish approval. This advisory check observes committed paths; it neither enforces agent permissions nor proves that the implementation meets its requirements. Dirty working-tree changes are excluded. **Changes since last review** uses the locally marked review commit as its comparison base and keeps the same limits.

## Check scope after Pipeline Apply

Commit the declaration before starting Apply. The run timeline reports paths
changed outside that scope after Apply and before the next stage. Open the run
output in the standalone app or VS Code to read the report. The report uses
the starting commit even if Apply edits the declaration.

The comparison covers regular-file contents captured before and after Apply.
It includes new unignored files and deletions, and excludes untouched edits
that were already in the worktree. It reports skipped files and unavailable
checkpoints. Ignored and excluded paths, symlinks, and mode-only changes are
outside coverage. Review the listed paths alongside the worktree diff before
committing. The report does not change files or block the chain.
