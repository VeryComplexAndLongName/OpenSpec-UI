## Context

The Gitea timer creates a run even when the last successful main Quality already started preparation. The producer's signed checkpoint is checked after authentication to the public mirror.

## Decisions

Use the existing serialized workflow and a read-only short job for timer events. Match the exact current main commit and inspect actual producer jobs, so skipped jobs do not suppress a missed notification. A prior attempt takes precedence even after failure. Manual dispatch remains available. Keep the producer's independent checks.

Checking only the signed manifest would still start the producer and miss failed attempts. A separate cron service would require another credential and state store.

## Non-Goals

No changes to registry publication, signing, product contracts or Gitea itself.

## Risks / Trade-offs

The timer still creates a short check. A missed notification may wait two hours plus queue time. Missing or incomplete history must stop the scheduled attempt. Manual recovery is needed for a failed producer.

## Migration Plan

Merge the checked workflow. Revert the workflow and policy together to restore hourly recovery.

The [live verification](tasks.md#2-verify-the-live-queue) confirms both the server scheduled-run and web UI transport contracts passed. Missing history can still require manual recovery.
