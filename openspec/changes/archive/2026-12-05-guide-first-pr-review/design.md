## Reuse the current example

Keep the sample report and test mapping in Core. Both hosts already open it
without a project or a running agent. Keep the existing command identifier as a callable alias so
keybindings and callers keep working. Put the sample's goal in the report
and link to it from the short public guide.

## Invite feedback after a clipboard success

Use the project's existing GitHub issue destination with a fixed title and
the single question as the draft body. Only an explicit user action opens
that draft. The draft includes no clipboard, environment, user or workspace
data. Keep this invitation on the example path so it does not interrupt
ordinary reviews. Dismissing it requires no state to be stored.

## Verification

Gitea Quality run 11095 passed on implementation head 5853fba851c01e2ac586507348649796aa05c339. The sample retains its in-memory report, while the entry now explains the missing-verification task. Both hosts expose the feedback link only after copying. The GitHub draft uses a fixed title and question, and contains no workspace, clipboard or user data. The Chromium sample and native command tests passed. The old VS Code command remains callable to preserve keybindings.
