## Context

ADR 0061 defines the host budget and admission socket. The installed act_runner uses the job's Docker options after applying runner defaults.

## Goals

Reduce reservations for dependency review, changeset verification and final status checks. Keep browser, integration and build jobs on the existing profile.

## Decisions

Set a one CPU and one GiB limit with swap disabled on the selected jobs. Use the pinned runner image explicitly. Keep the existing runner label and identity so the admission daemon can verify the actual limits. A separate runner would add a deployment and reservation for metadata jobs that only need a smaller profile.

## CI audit

The existing audit reported new advisories in the base lockfile. Update only the affected cross-spawn and ws entries to patched releases. Retain the mandatory audit.

## Verification

Validate YAML and compare job dependencies and conditions locally. Verify container limits with the installed runner and let the Gitea quality workflow verify the full result.
