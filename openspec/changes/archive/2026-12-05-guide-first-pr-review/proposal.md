## Why

A newcomer can open a fictional PR Review, but the entry point does not say
which workflow it teaches. The example ends at the clipboard and offers no
way to say why someone might stop before trying a real pull request.

## What Changes

- Make the existing example discoverable as Try PR Review in standalone and
  VS Code. Guide the reviewer to a scenario without a linked check, its
  sample JUnit testcase, and the PR summary.
- Offer an optional public feedback draft after a successful copy. Its one
  question asks what would stop the person using PR Review on a real review.
- Provide a short guide that the product site can link to, including the
  exercise and how to continue in the two Workbench hosts.

## Capabilities

- `pr-review`: a guided first review ending with an optional feedback draft.

## Changelog

- Standalone Workbench and VS Code: Choose Try PR Review to practice following
  verification evidence through a sample pull request. After copying the
  summary, optionally open an editable feedback draft.
