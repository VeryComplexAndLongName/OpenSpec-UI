## Context

Both runners advertise `openspec-checks` and have the same base image and Node.js runtime. The validation job needs the PR base ref and the final gate consumes only the results of its prerequisites.

## Decisions

Use the shared checks label for both jobs. Retain the single aggregate gate, including its always condition and full dependency list. A dedicated Dev label would remove local fallback. Sharing the publication label would expose release jobs to Dev.

## Non-Goals

Gitea implementation, release permissions, protocol changes and verification coverage are outside this change.

## Risks / Trade-offs

A busy Dev runner can still queue checks. Verify the base fetch and gate result on real PR runs. The shared label permits either host to accept a job.

The production audit rejected ws 8.23.1. Require at least 8.23.4 in both runtime manifests so a fresh CLI installation also receives the fix. Keep the audit threshold and all WebSocket protocol checks intact.

The [live verification](tasks.md#2-verify-the-live-queue) confirms both the server scheduled-run and web UI transport contracts passed. The shared label still depends on available runner capacity.
