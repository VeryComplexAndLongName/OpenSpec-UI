## Context

Both runners advertise `openspec-checks` and have the same base image and Node.js runtime. The validation job needs the PR base ref and the final gate consumes only the results of its prerequisites.

## Decisions

Use the shared checks label for both jobs. Retain the single aggregate gate, including its always condition and full dependency list. A dedicated Dev label would remove local fallback. Sharing the publication label would expose release jobs to Dev.

## Non-Goals

Gitea implementation, release permissions, product behavior and verification coverage are outside this change.

## Risks / Trade-offs

A busy Dev runner can still queue checks. Verify the base fetch and gate result on real PR runs. The shared label permits either host to accept a job.
