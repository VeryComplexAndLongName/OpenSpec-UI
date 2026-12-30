## Context

Both jobs require the same Playwright image. The Dev runner has two CPUs and six GiB per job and accepts one job at a time.

## Decisions

Provision the existing Playwright image in the Dev runner's own Docker engine. Route both jobs through `openspec-checks` and retain the established job limits. Adding the dedicated label to Dev would also allow publication jobs. Pinning the checks to Dev would lose local fallback. Installing a browser on the VM would not make it available in the job containers.

## Non-Goals

Gitea implementation, release permissions, product behavior and verification coverage are outside this change.

## Risks / Trade-offs

A cold editor download can add time. Check the image identity, Chromium, Xvfb and editor access on Dev. Verify real assignments and the required checks before closing the change.

The [live verification](tasks.md#2-verify-the-live-queue) confirms both the server scheduled-run and web UI transport contracts passed. The cold-cache risk remains. The runner uses the same Playwright image as the dedicated engine.
