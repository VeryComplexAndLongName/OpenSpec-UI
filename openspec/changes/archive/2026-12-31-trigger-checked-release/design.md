## Context

Gitea emits a completed Quality event with the originating branch, event and conclusion. The producer independently verifies authoritative main, the successful push run, required jobs and exact artifacts.

## Decisions

Use the completed Quality event with a main push and success guard. Retain the single producer concurrency group and the hourly retry for missed events or delayed artifacts. Polling alone delays new releases. Removing the timer would lose automatic recovery. Running preparation inside Quality would expose producer credentials to a test workflow.

## Non-Goals

The change leaves registry publication, permissions, signing, protected branches and verification coverage intact.

## Risks / Trade-offs

A delayed or duplicate notification can arrive after another push. The producer checks current main and its existing checkpoint before writing. Recovery may take up to an hour plus queue time.

The [live verification](tasks.md#2-verify-the-live-queue) confirms both the server scheduled-run and web UI transport contracts passed. Queue delays and missed notifications remain possible.
