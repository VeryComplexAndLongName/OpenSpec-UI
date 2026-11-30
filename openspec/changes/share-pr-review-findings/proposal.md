## Why

PR Review findings are local to a repository and its linked worktrees. A
reviewer starting from another checkout has to ask for the latest notes.

## What Changes

- Preview a findings comment for the open pull request or merge request that
  matches the reviewed commit.
- Publish after explicit confirmation. Later confirmations update the
  authenticated reviewer's Workbench comment on that request.
- Put finding status, location and reviewed or decision commits in the
  comment so the next reviewer can read the handoff on the forge.

## Capabilities

### Modified Capabilities

- `pr-review` gains an opt-in shared findings comment.

## Impact

Use the existing Gitea, GitLab and GitHub credentials and worktree guard.
The forge receives the previewed findings only. Other PR Review evidence and
the local finding ledger stay outside the comment.

## Changelog

Affected deliveries include `openspec-ui-vscode`, `@openspec-ui/server`, and
`@openspec-ui/cli`.

- Preview and share a PR Review findings comment with your team on Gitea,
  GitLab or GitHub. Publish explicitly and update your own Workbench comment
  as findings change.
