# LinkedIn post: check-the-workspace-pins

Publish on 2027-01-09, three days after the site article on 2027-01-06.
Attach `docs/articles/site/check-the-workspace-pins/cover.jpg`.

## Post

Two people run the same OpenSpec change and get different behavior. Before comparing prompts, check whether they used the same OpenSpec version and read the same project instructions.

Workbench's Diagnose Workspace can compare the CLI version and the fingerprints of files such as AGENTS.md with the expectations committed in openspec/workbench-tools.json. It works in VS Code and from the terminal.

The write-up includes an example declaration and explains why Windows line endings do not cause a mismatch by themselves.

Full write-up: https://openspec-ui.dev/articles/check-the-workspace-pins/
