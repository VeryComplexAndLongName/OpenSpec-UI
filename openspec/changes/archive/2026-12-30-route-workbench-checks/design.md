## Context

The stock scheduler selects a runner by its advertised labels. A Worker recommendation alone does not affect that selection.

## Decisions

Use the shared `openspec-checks` label for quality and dependency review. The local runner retains the label when Dev is unavailable. Pinning the checks to Dev would lose that fallback. Adding `openspec-ci` to Dev would also admit release jobs. Keep browser and extension checks on the host with their established environment.

## Non-Goals

Gitea implementation, publication credentials, product interfaces and test coverage are outside this change.

## Risks / Trade-offs

An unadvertised label would leave jobs queued. Verify both registrations and inspect the actual PR assignment. Dev has a separate cache, so its first build may take longer.

The [live verification](tasks.md#2-verify-the-live-queue) confirms the server scheduled-run and web UI transport contracts passed. The cold-cache cost remains. A duplicate tool-cache mount initially blocked container creation on Dev. Removing the explicit bind restored the automatic mount.
